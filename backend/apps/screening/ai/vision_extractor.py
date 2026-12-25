import base64
import io
import json
import logging
import re
from dataclasses import dataclass, field
from django.conf import settings

logger = logging.getLogger(__name__)

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp", ".bmp")


@dataclass
class VisionExtractResult:
    raw_text: str = ""
    structured_data: dict = field(default_factory=dict)
    confidence: float = 0.0
    engine: str = "none"
    warning: str = ""


def is_image_filename(filename: str) -> bool:
    return filename.lower().endswith(IMAGE_EXTENSIONS)


def _preprocess_image_bytes(file_bytes: bytes) -> tuple[bytes, str]:
    """Chuẩn hóa hướng EXIF, chuyển RGB và resize hợp lý trước khi gửi sang GPU."""
    try:
        from PIL import Image, ImageOps

        img = Image.open(io.BytesIO(file_bytes))
        img = ImageOps.exif_transpose(img)
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
        elif img.mode == "L":
            img = img.convert("RGB")

        w, h = img.size
        # Phóng nhẹ ảnh quá nhỏ để OCR/VLM đọc rõ chữ nhỏ trên CV
        if max(w, h) < 1000:
            scale = 1200 / max(w, h)
            img = img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
        # Giới hạn cạnh lớn nhất 2200px để truyền mạng nhanh mà vẫn sắc nét
        elif max(w, h) > 2200:
            scale = 2200 / max(w, h)
            img = img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)

        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=92)
        return buf.getvalue(), "image/jpeg"
    except Exception:
        return file_bytes, "image/png"


def render_pdf_pages_to_images(file_bytes: bytes, max_pages: int = 3) -> list[bytes]:
    """Chuyển các trang PDF scan sang ảnh PNG để gửi cho Vision AI."""
    import fitz  # PyMuPDF

    doc = fitz.open(stream=file_bytes, filetype="pdf")
    images: list[bytes] = []
    for idx, page in enumerate(doc):
        if idx >= max_pages:
            break
        pix = page.get_pixmap(dpi=180)
        images.append(pix.tobytes("png"))
    return images


def _structured_to_clean_text(structured: dict, fallback_text: str) -> str:
    """Bổ sung từ khóa có cấu trúc vào văn bản sạch nếu VLM tách riêng JSON."""
    parts = [fallback_text.strip()] if fallback_text.strip() else []
    if not structured:
        return "\n".join(parts).strip()

    skills = structured.get("skills") or []
    if isinstance(skills, list) and skills and not fallback_text.strip():
        parts.append("Skills: " + ", ".join(str(s) for s in skills))
    return "\n".join(parts).strip()


def _call_gpu_worker(image_bytes: bytes, filename: str, mime_type: str) -> VisionExtractResult:
    """Gửi ảnh sang máy GPU Worker qua HTTP API (/extract-cv)."""
    worker_url = getattr(settings, "AI_GPU_WORKER_URL", "").strip().rstrip("/")
    if not worker_url:
        return VisionExtractResult(
            warning="Chưa cấu hình AI_GPU_WORKER_URL để kết nối máy GPU đọc ảnh CV."
        )

    import httpx

    headers = {}
    api_key = getattr(settings, "AI_GPU_API_KEY", "").strip()
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    b64 = base64.b64encode(image_bytes).decode("ascii")
    payload = {
        "filename": filename,
        "mime_type": mime_type,
        "image_base64": b64,
    }
    try:
        with httpx.Client(timeout=90.0) as client:
            resp = client.post(f"{worker_url}/extract-cv", json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
        raw_text = (data.get("raw_text") or "").strip()
        structured = data.get("structured_data") or {}
        if not isinstance(structured, dict):
            structured = {}
        clean_text = _structured_to_clean_text(structured, raw_text)
        return VisionExtractResult(
            raw_text=clean_text,
            structured_data=structured,
            confidence=float(data.get("confidence") or 0.0),
            engine=str(data.get("engine") or "gpu-worker"),
            warning=str(data.get("warning") or ""),
        )
    except Exception as exc:
        logger.warning("GPU worker extract failed: %s", exc)
        return VisionExtractResult(
            warning=f"Không kết nối được máy GPU ({worker_url}): {exc}"
        )


def _call_vision_llm_fallback(image_bytes: bytes, mime_type: str) -> VisionExtractResult:
    """Fallback sang Ollama Vision / Cloud Vision LLM nếu được cấu hình."""
    api_key = getattr(settings, "LLM_API_KEY", "").strip()
    base_url = getattr(settings, "LLM_BASE_URL", "").strip()
    model = getattr(settings, "LLM_MODEL", "").strip()
    if not (api_key and model):
        return VisionExtractResult()

    try:
        from openai import OpenAI

        b64 = base64.b64encode(image_bytes).decode("ascii")
        client = OpenAI(api_key=api_key, base_url=base_url or None, timeout=60.0)
        prompt = (
            "Đọc toàn bộ nội dung CV trong ảnh theo đúng thứ tự cột (không trộn cột trái và phải). "
            "Trả về JSON hợp lệ với 2 khóa: "
            "`raw_text` (toàn văn CV sạch) và `structured_data` "
            "(object gồm `candidate_name`, `years_of_exp` số thực, `skills` mảng chuỗi, `education` mảng, `experience` mảng)."
        )
        res = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{b64}"}},
                    ],
                }
            ],
            max_tokens=1800,
        )
        content = (res.choices[0].message.content or "").strip()
        match = re.search(r"\{.*\}", content, flags=re.DOTALL)
        if match:
            parsed = json.loads(match.group(0))
            raw_text = str(parsed.get("raw_text") or "").strip()
            structured = parsed.get("structured_data") or {}
            if raw_text:
                return VisionExtractResult(
                    raw_text=raw_text,
                    structured_data=structured if isinstance(structured, dict) else {},
                    confidence=0.85,
                    engine=f"vision-llm:{model}",
                )
        if content:
            return VisionExtractResult(raw_text=content, confidence=0.7, engine=f"vision-llm:{model}")
    except Exception as exc:
        logger.warning("Vision LLM fallback failed: %s", exc)
    return VisionExtractResult()


def extract_cv_from_image_bytes(filename: str, file_bytes: bytes) -> VisionExtractResult:
    """Trích xuất văn bản + JSON cấu trúc từ ảnh CV qua GPU Worker (có fallback)."""
    norm_bytes, mime_type = _preprocess_image_bytes(file_bytes)
    res = _call_gpu_worker(norm_bytes, filename, mime_type)
    if res.raw_text:
        return res

    fallback = _call_vision_llm_fallback(norm_bytes, mime_type)
    if fallback.raw_text:
        return fallback

    return res


def check_gpu_worker_health() -> dict:
    """Kiểm tra trạng thái máy GPU Worker từ Backend."""
    worker_url = getattr(settings, "AI_GPU_WORKER_URL", "").strip().rstrip("/")
    if not worker_url:
        return {"configured": False, "online": False, "url": ""}

    import httpx

    headers = {}
    api_key = getattr(settings, "AI_GPU_API_KEY", "").strip()
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    try:
        with httpx.Client(timeout=3.0) as client:
            resp = client.get(f"{worker_url}/health", headers=headers)
            resp.raise_for_status()
            info = resp.json()
        return {"configured": True, "online": True, "url": worker_url, **info}
    except Exception as exc:
        return {"configured": True, "online": False, "url": worker_url, "error": str(exc)}
