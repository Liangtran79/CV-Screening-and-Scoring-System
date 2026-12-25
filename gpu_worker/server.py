import base64
import io
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from PIL import Image
from pydantic import BaseModel

load_dotenv()

app = FastAPI(title="Al-UTH GPU Vision Worker", version="1.0.0")

API_KEY = os.getenv("AI_GPU_API_KEY", "").strip()
VISION_ENGINE = os.getenv("VISION_ENGINE", "vlm").strip().lower()  # vlm | paddleocr | easyocr
VLM_BASE_URL = os.getenv("VLM_BASE_URL", "http://127.0.0.1:11434/v1").strip()
VLM_API_KEY = os.getenv("VLM_API_KEY", "ollama").strip()
VLM_MODEL = os.getenv("VLM_MODEL", "qwen2.5vl:7b").strip()
BACKEND_URL = os.getenv("BACKEND_URL", "").strip()

_ocr_instance = None
_train_proc: subprocess.Popen | None = None


class ExtractRequest(BaseModel):
    filename: str
    mime_type: str = "image/jpeg"
    image_base64: str


class TrainRequest(BaseModel):
    backend_url: str = ""
    verified_only: bool = True


def _check_auth(authorization: str | None) -> None:
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Invalid AI_GPU_API_KEY")


def _gpu_info() -> dict:
    try:
        import torch

        if torch.cuda.is_available():
            props = torch.cuda.get_device_properties(0)
            return {
                "cuda": True,
                "device": props.name,
                "vram_gb": round(props.total_memory / (1024**3), 2),
            }
    except Exception:
        pass
    return {"cuda": False, "device": "CPU", "vram_gb": 0}


def _extract_with_vlm(b64_image: str, mime_type: str) -> dict:
    from openai import OpenAI

    client = OpenAI(api_key=VLM_API_KEY or "ollama", base_url=VLM_BASE_URL, timeout=90.0)
    prompt = (
        "Bạn là hệ thống AI phân tích CV chuyên sâu. Hãy đọc toàn bộ nội dung trong ảnh CV này "
        "theo đúng thứ tự từng cột và từng mục (không trộn lẫn cột trái và cột phải). "
        "Trả về DUY NHẤT một JSON hợp lệ (không thêm markdown) theo cấu trúc:\n"
        "{\n"
        '  "raw_text": "Toàn bộ nội dung chữ sạch của CV",\n'
        '  "structured_data": {\n'
        '    "candidate_name": "",\n'
        '    "years_of_exp": 0.0,\n'
        '    "skills": ["..."],\n'
        '    "education": ["..."],\n'
        '    "experience": ["..."]\n'
        "  }\n"
        "}"
    )
    res = client.chat.completions.create(
        model=VLM_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{b64_image}"}},
                ],
            }
        ],
        max_tokens=2200,
        temperature=0.1,
    )
    content = (res.choices[0].message.content or "").strip()
    match = re.search(r"\{.*\}", content, flags=re.DOTALL)
    if match:
        parsed = json.loads(match.group(0))
        raw_text = str(parsed.get("raw_text") or "").strip()
        structured = parsed.get("structured_data") or {}
        if raw_text:
            return {
                "raw_text": raw_text,
                "structured_data": structured if isinstance(structured, dict) else {},
                "confidence": 0.92,
                "engine": f"gpu-vlm:{VLM_MODEL}",
            }
    return {
        "raw_text": content,
        "structured_data": {},
        "confidence": 0.75,
        "engine": f"gpu-vlm:{VLM_MODEL}",
    }


def _extract_with_ocr(img_bytes: bytes) -> dict:
    global _ocr_instance
    import numpy as np

    img = np.array(Image.open(io.BytesIO(img_bytes)).convert("RGB"))
    if VISION_ENGINE == "paddleocr":
        if _ocr_instance is None:
            from paddleocr import PaddleOCR

            _ocr_instance = PaddleOCR(use_angle_cls=True, lang="vi")
        result = _ocr_instance.ocr(img, cls=True) or []
        lines, confs = [], []
        for page in result:
            for item in page or []:
                text, conf = item[1][0], float(item[1][1])
                if text.strip():
                    lines.append(text.strip())
                    confs.append(conf)
        return {
            "raw_text": "\n".join(lines),
            "structured_data": {},
            "confidence": round(sum(confs) / len(confs), 3) if confs else 0.0,
            "engine": "gpu-paddleocr",
        }

    # easyocr
    if _ocr_instance is None:
        import easyocr

        _ocr_instance = easyocr.Reader(["vi", "en"], gpu=_gpu_info()["cuda"])
    rows = _ocr_instance.readtext(img, detail=1, paragraph=True)
    lines = [r[1].strip() for r in rows if len(r) >= 2 and str(r[1]).strip()]
    return {
        "raw_text": "\n".join(lines),
        "structured_data": {},
        "confidence": 0.85 if lines else 0.0,
        "engine": "gpu-easyocr",
    }


@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    _check_auth(authorization)
    return {
        "status": "ok",
        "engine": VISION_ENGINE,
        "model": VLM_MODEL if VISION_ENGINE == "vlm" else VISION_ENGINE,
        "gpu": _gpu_info(),
        "training_active": _train_proc is not None and _train_proc.poll() is None,
    }


@app.post("/extract-cv")
def extract_cv(req: ExtractRequest, authorization: str | None = Header(default=None)):
    _check_auth(authorization)
    img_bytes = base64.b64decode(req.image_base64)
    if VISION_ENGINE == "vlm":
        return _extract_with_vlm(req.image_base64, req.mime_type)
    return _extract_with_ocr(img_bytes)


@app.post("/train")
def trigger_train(req: TrainRequest, authorization: str | None = Header(default=None)):
    global _train_proc
    _check_auth(authorization)
    if _train_proc is not None and _train_proc.poll() is None:
        return {"started": False, "detail": "Tiến trình huấn luyện trên GPU đang chạy."}

    target_backend = (req.backend_url or BACKEND_URL).strip()
    if not target_backend:
        raise HTTPException(status_code=400, detail="Thiếu BACKEND_URL để kéo dataset.")

    script = Path(__file__).parent / "train_vision.py"
    env = os.environ.copy()
    env["BACKEND_URL"] = target_backend
    _train_proc = subprocess.Popen([sys.executable, str(script)], env=env)
    return {"started": True, "pid": _train_proc.pid, "detail": "Đã kích hoạt huấn luyện trên GPU."}
