"""Script kéo dataset ảnh CV đã duyệt từ Backend và chuẩn bị / fine-tune trên GPU."""
import base64
import json
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

load_dotenv()

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000").rstrip("/")
API_KEY = os.getenv("AI_GPU_API_KEY", "").strip()
OUT_DIR = Path(__file__).parent / "dataset_export"


def fetch_and_prepare_dataset(verified_only: bool = True) -> list[dict]:
    headers = {"Authorization": f"Bearer {API_KEY}"} if API_KEY else {}
    url = f"{BACKEND_URL}/api/ai/vision-dataset"
    with httpx.Client(timeout=60.0) as client:
        resp = client.get(url, params={"verified_only": str(verified_only).lower()}, headers=headers)
        resp.raise_for_status()
        data = resp.json()

    samples = data.get("samples") or []
    img_dir = OUT_DIR / "images"
    img_dir.mkdir(parents=True, exist_ok=True)
    jsonl_path = OUT_DIR / "train.jsonl"

    records = []
    with jsonl_path.open("w", encoding="utf-8") as f:
        for s in samples:
            img_name = f"cv_{s['resume_id']}_{Path(s['filename']).name}"
            if not img_name.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
                img_name += ".png"
            img_path = img_dir / img_name
            img_path.write_bytes(base64.b64decode(s["image_base64"]))

            row = {
                "image": str(img_path),
                "industry": s.get("detected_industry", ""),
                "years_of_exp": s.get("years_of_exp", 0.0),
                "raw_text": s.get("raw_text", ""),
                "structured_data": s.get("structured_data", {}),
            }
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
            records.append(row)

    print(f"[GPU Train] Đã lưu {len(records)} mẫu ảnh CV vào {jsonl_path}")
    return records


def run_embedding_finetune(records: list[dict]) -> None:
    """Fine-tune nhẹ SentenceTransformer trên GPU từ (raw_text -> industry) nếu đủ dữ liệu."""
    if len(records) < 10:
        print(f"[GPU Train] Mới có {len(records)} mẫu (<10). Dừng ở bước xuất dataset.")
        return

    try:
        import torch
        from sentence_transformers import InputExample, SentenceTransformer, losses
        from torch.utils.data import DataLoader
    except ImportError:
        print("[GPU Train] Chưa cài sentence-transformers/torch, bỏ qua bước fine-tune.")
        return

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model_name = os.getenv("EMBEDDING_BASE_MODEL", "paraphrase-multilingual-MiniLM-L12-v2")
    model = SentenceTransformer(model_name, device=device)

    examples = [
        InputExample(texts=[r["raw_text"][:1500], f"Ngành nghề phù hợp: {r['industry']}"])
        for r in records
        if r["raw_text"].strip() and r["industry"].strip()
    ]
    if len(examples) < 5:
        print("[GPU Train] Không đủ cặp (text, industry) hợp lệ để fine-tune.")
        return

    loader = DataLoader(examples, shuffle=True, batch_size=8)
    loss = losses.MultipleNegativesRankingLoss(model)
    save_dir = Path(__file__).parent / "trained_models" / "cv_embedding_gpu"
    save_dir.mkdir(parents=True, exist_ok=True)
    model.fit(train_objectives=[(loader, loss)], epochs=2, warmup_steps=5, output_path=str(save_dir))
    print(f"[GPU Train] Hoàn tất fine-tune trên {device}! Model lưu tại {save_dir}")


if __name__ == "__main__":
    rows = fetch_and_prepare_dataset(verified_only=True)
    run_embedding_finetune(rows)
