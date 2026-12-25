import io
import re
from .vision_extractor import (
    extract_cv_from_image_bytes,
    is_image_filename,
    render_pdf_pages_to_images,
)


def extract_cv_content(filename: str, file_bytes: bytes) -> dict:
    """Trích xuất nội dung CV từ PDF/DOCX/TXT/Ảnh (kể cả PDF scan qua Vision AI)."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        import fitz  # PyMuPDF

        doc = fitz.open(stream=file_bytes, filetype="pdf")
        pages = [page.get_text("text", sort=True) for page in doc]
        text = "\n".join(pages).strip()
        if len(text) >= 30:
            return {
                "text": text,
                "warning": "",
                "source_type": "pdf",
                "structured_data": {},
                "ocr_confidence": 1.0,
                "ocr_engine": "pymupdf",
            }

        # PDF scan/ảnh: chuyển trang sang ảnh và gửi Vision AI
        page_images = render_pdf_pages_to_images(file_bytes, max_pages=3)
        texts, structured_merged, confs, engines, warnings = [], {}, [], [], []
        for idx, img_bytes in enumerate(page_images, start=1):
            res = extract_cv_from_image_bytes(f"{filename}#page{idx}.png", img_bytes)
            if res.raw_text:
                texts.append(res.raw_text)
            if res.structured_data and not structured_merged:
                structured_merged = res.structured_data
            if res.confidence:
                confs.append(res.confidence)
            if res.engine != "none":
                engines.append(res.engine)
            if res.warning:
                warnings.append(res.warning)

        merged_text = "\n\n".join(texts).strip()
        return {
            "text": merged_text,
            "warning": "" if merged_text else (warnings[0] if warnings else "PDF không có lớp văn bản, cần Vision/OCR."),
            "source_type": "pdf_scan",
            "structured_data": structured_merged,
            "ocr_confidence": round(sum(confs) / len(confs), 3) if confs else 0.0,
            "ocr_engine": engines[0] if engines else "none",
        }

    if is_image_filename(lower):
        res = extract_cv_from_image_bytes(filename, file_bytes)
        return {
            "text": res.raw_text,
            "warning": res.warning,
            "source_type": "image",
            "structured_data": res.structured_data,
            "ocr_confidence": res.confidence,
            "ocr_engine": res.engine,
        }

    if lower.endswith(".docx"):
        from docx import Document

        doc = Document(io.BytesIO(file_bytes))
        parts = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                parts.append(" ".join(cell.text.strip() for cell in row.cells if cell.text.strip()))
        return {
            "text": "\n".join(parts).strip(),
            "warning": "",
            "source_type": "docx",
            "structured_data": {},
            "ocr_confidence": 1.0,
            "ocr_engine": "python-docx",
        }

    if lower.endswith(".txt"):
        return {
            "text": file_bytes.decode("utf-8", errors="ignore").strip(),
            "warning": "",
            "source_type": "txt",
            "structured_data": {},
            "ocr_confidence": 1.0,
            "ocr_engine": "utf-8",
        }

    return {
        "text": "",
        "warning": f"Định dạng chưa hỗ trợ: {filename} (hỗ trợ PDF, DOCX, TXT, PNG, JPG, WEBP).",
        "source_type": "unknown",
        "structured_data": {},
        "ocr_confidence": 0.0,
        "ocr_engine": "none",
    }


def extract_text_from_bytes(filename: str, file_bytes: bytes) -> tuple[str, str]:
    """Trích xuất văn bản từ PDF/DOCX/TXT/Ảnh. Trả về (text, warning)."""
    res = extract_cv_content(filename, file_bytes)
    return res["text"], res["warning"]


def anonymize_pii(text: str) -> str:
    """Che email, số điện thoại để giảm thiên lệch khi chấm điểm."""
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.-]+", "[EMAIL]", text)
    text = re.sub(r"(?:\+84|0)(?:\s|\.|-)?\d{2,3}(?:\s|\.|-)?\d{3}(?:\s|\.|-)?\d{3,4}", "[PHONE]", text)
    return text


def extract_years_of_exp(text: str) -> float:
    """Ước lượng số năm kinh nghiệm từ các cụm số năm phổ biến (VN & EN)."""
    matches = re.findall(
        r"(\d+(?:[.,]\d+)?)\s*\+?\s*(?:năm|nam|years?|yrs?)\s*(?:kinh nghiệm|exp(?:erience)?)?",
        text,
        flags=re.IGNORECASE,
    )
    if not matches:
        return 0.0
    values = [float(m.replace(",", ".")) for m in matches]
    # Lọc giá trị bất hợp lý (> 40 năm thường là năm sinh hoặc nhầm số)
    valid = [v for v in values if 0 <= v <= 40]
    return max(valid) if valid else 0.0


def extract_skills_from_jd(jd_text: str) -> list[str]:
    """Tách danh sách kỹ năng/từ khóa động từ JD đa ngành (dựa trên dấu phẩy, gạch đầu dòng, cụm ngắn)."""
    lines = re.split(r"[\n;•●\-:]+", jd_text)
    candidates: list[str] = []
    seen: set[str] = set()
    for line in lines:
        for chunk in line.split(","):
            token = chunk.strip(" .:\t\r")
            words = token.split()
            if 1 <= len(words) <= 4 and len(token) >= 2:
                key = token.lower()
                if key not in seen:
                    seen.add(key)
                    candidates.append(token)
    return candidates[:25]
