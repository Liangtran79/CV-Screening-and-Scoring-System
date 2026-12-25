import base64
import hashlib
from pathlib import Path
from django.conf import settings
from django.core.files.base import ContentFile
from django.db.models import Count, Q
from .ai.classifier import predict_industry
from .ai.evaluate import load_or_run_benchmark
from .ai.explainer import generate_candidate_tips, generate_hr_explanation
from .ai.matchers import semantic_score, tfidf_score
from .ai.parser import anonymize_pii, extract_cv_content, extract_skills_from_jd, extract_years_of_exp
from .ai.rules import evaluate_hard_constraints
from .ai.vision_extractor import check_gpu_worker_health
from .models import CandidateAnalysis, JobDescription, Resume, ScreeningResult, ScreeningSession


def _resolve_llm_target(explainer_mode: str) -> tuple[str, str, str]:
    """Trả về (api_key, model, base_url) theo chế độ HR chọn."""
    if explainer_mode == "ollama":
        return "ollama", settings.OLLAMA_MODEL, settings.OLLAMA_BASE_URL
    if explainer_mode == "cloud":
        return settings.LLM_API_KEY, settings.LLM_MODEL, settings.LLM_BASE_URL
    if explainer_mode == "auto":
        return settings.LLM_API_KEY, settings.LLM_MODEL, settings.LLM_BASE_URL
    return "", "", ""


def _score_cv_against_jd(
    filename: str,
    file_bytes: bytes,
    jd_text: str,
    min_years_exp: float,
    skills: list[str],
    weights: dict[str, float],
    embedding_model: str = "",
):
    extracted = extract_cv_content(filename, file_bytes)
    raw_text = extracted["text"]
    warning = extracted["warning"]
    structured = extracted["structured_data"] or {}
    anon_text = anonymize_pii(raw_text)
    years = extract_years_of_exp(raw_text)
    if years == 0.0 and structured.get("years_of_exp"):
        try:
            years = max(0.0, min(40.0, float(structured["years_of_exp"])))
        except (TypeError, ValueError):
            pass
    industry = predict_industry(anon_text)

    rule_res = evaluate_hard_constraints(
        cv_text=anon_text,
        cv_years=years,
        required_skills=skills,
        min_years_exp=min_years_exp,
    )

    chosen_model = embedding_model or settings.EMBEDDING_MODEL
    tfidf = tfidf_score(anon_text, jd_text) if anon_text else 0.0
    sem = (
        tfidf
        if chosen_model == "tfidf-only"
        else (semantic_score(anon_text, jd_text, chosen_model) if anon_text else 0.0)
    )

    total_w = max(weights.get("semantic", 0.5) + weights.get("skill", 0.35) + weights.get("tfidf", 0.15), 1e-6)
    final = (
        weights.get("semantic", 0.5) * sem
        + weights.get("skill", 0.35) * rule_res.skill_score
        + weights.get("tfidf", 0.15) * tfidf
    ) / total_w

    return {
        "raw_text": raw_text,
        "anon_text": anon_text,
        "years": years,
        "industry": industry,
        "rule_res": rule_res,
        "scores": {
            "tfidf_score": round(tfidf * 100, 2),
            "semantic_score": round(sem * 100, 2),
            "rule_score": round(rule_res.skill_score * 100, 2),
            "final_score": round(final * 100, 2),
        },
        "warning": warning,
        "source_type": extracted["source_type"],
        "structured_data": structured,
        "ocr_confidence": extracted["ocr_confidence"],
        "ocr_engine": extracted["ocr_engine"],
    }


def _save_resume_record(filename: str, file_bytes: bytes, res: dict) -> Resume:
    file_hash = hashlib.sha256(file_bytes).hexdigest()
    resume = Resume.objects.create(
        filename=filename,
        file_hash=file_hash,
        source_type=res["source_type"],
        raw_text=res["raw_text"],
        anonymized_text=res["anon_text"],
        structured_data=res["structured_data"],
        ocr_confidence=res["ocr_confidence"],
        ocr_engine=res["ocr_engine"],
        detected_industry=res["industry"],
        years_of_exp=res["years"],
    )
    if res["source_type"] in ("image", "pdf_scan") and file_bytes:
        # Lưu file ảnh gốc để làm kho dữ liệu fine-tune Vision AI
        existing = Resume.objects.filter(file_hash=file_hash).exclude(file="").first()
        if existing:
            resume.file = existing.file
            resume.save(update_fields=["file"])
        else:
            resume.file.save(filename, ContentFile(file_bytes), save=True)
    return resume


def analyze_single_cv(
    filename: str,
    file_bytes: bytes,
    jd_text: str,
    min_years_exp: float,
    required_skills: list[str],
    embedding_model: str = "",
    explainer_mode: str = "auto",
    user=None,
) -> dict:
    skills = required_skills or extract_skills_from_jd(jd_text)
    res = _score_cv_against_jd(
        filename,
        file_bytes,
        jd_text,
        min_years_exp,
        skills,
        {"semantic": 0.5, "skill": 0.35, "tfidf": 0.15},
        embedding_model=embedding_model,
    )
    if len(res["anon_text"].strip()) >= 50 or res["source_type"] in ("image", "pdf_scan"):
        _save_resume_record(filename, file_bytes, res)
    api_key, llm_model, base_url = _resolve_llm_target(explainer_mode)
    tips = generate_candidate_tips(
        cv_text=res["anon_text"],
        jd_text=jd_text,
        missing_skills=res["rule_res"].missing_skills,
        api_key=api_key,
        model=llm_model,
        base_url=base_url,
    )
    payload = {
        "filename": filename,
        "detected_industry": res["industry"],
        "years_of_exp": res["years"],
        "passed_rules": res["rule_res"].passed,
        "reject_reason": res["rule_res"].reject_reason,
        "scores": res["scores"],
        "matched_skills": res["rule_res"].matched_skills,
        "missing_skills": res["rule_res"].missing_skills,
        "tips": tips,
        "warning": res["warning"],
        "source_type": res["source_type"],
        "ocr_preview": res["raw_text"][:3000],
        "structured_data": res["structured_data"],
    }
    CandidateAnalysis.objects.create(
        user=user,
        jd_preview=jd_text.strip()[:160],
        **payload,
    )
    return payload


def get_candidate_history(user=None) -> list[dict]:
    qs = CandidateAnalysis.objects.all()
    if user is not None and user.is_authenticated:
        qs = qs.filter(user=user)
    return [
        {
            "id": item.id,
            "filename": item.filename,
            "jd_preview": item.jd_preview,
            "detected_industry": item.detected_industry,
            "years_of_exp": item.years_of_exp,
            "passed_rules": item.passed_rules,
            "reject_reason": item.reject_reason,
            "scores": item.scores,
            "matched_skills": item.matched_skills,
            "missing_skills": item.missing_skills,
            "tips": item.tips,
            "warning": item.warning,
            "created_at": item.created_at.isoformat(),
        }
        for item in qs[:20]
    ]


def update_candidate_history_item(item_id: int, filename: str | None = None, detected_industry: str | None = None) -> dict | None:
    item = CandidateAnalysis.objects.filter(id=item_id).first()
    if not item:
        return None
    if filename is not None and filename.strip():
        item.filename = filename.strip()
    if detected_industry is not None and detected_industry.strip():
        item.detected_industry = detected_industry.strip()
    item.save()
    return {"id": item.id, "filename": item.filename, "detected_industry": item.detected_industry}


def delete_candidate_history_item(item_id: int) -> bool:
    deleted, _ = CandidateAnalysis.objects.filter(id=item_id).delete()
    return deleted > 0


def update_hr_session_title(session_id: int, job_title: str) -> dict | None:
    session = ScreeningSession.objects.select_related("job").filter(id=session_id).first()
    if not session:
        return None
    if job_title.strip():
        session.job.title = job_title.strip()
        session.job.save()
    return {"session_id": session.id, "job_title": session.job.title}


def delete_hr_session(session_id: int) -> bool:
    deleted, _ = ScreeningSession.objects.filter(id=session_id).delete()
    return deleted > 0


def screen_batch_cvs(
    job_title: str,
    jd_text: str,
    min_years_exp: float,
    required_skills: list[str],
    weights: dict[str, float],
    files_payload: list[tuple[str, bytes]],
    user=None,
    embedding_model: str = "",
    explainer_mode: str = "auto",
) -> dict:
    skills = required_skills or extract_skills_from_jd(jd_text)
    job = JobDescription.objects.create(
        title=job_title,
        raw_text=jd_text,
        required_skills=skills,
        min_years_exp=min_years_exp,
        created_by=user,
    )
    session = ScreeningSession.objects.create(job=job, weights=weights)

    items = []
    for filename, file_bytes in files_payload:
        res = _score_cv_against_jd(
            filename, file_bytes, jd_text, min_years_exp, skills, weights, embedding_model=embedding_model
        )
        resume = _save_resume_record(filename, file_bytes, res)
        items.append((resume, res))

    # Sắp xếp đạt rule lên trước, điểm giảm dần; chỉ gọi LLM giải thích cho Top 5 đạt
    items.sort(key=lambda x: (x[1]["rule_res"].passed, x[1]["scores"]["final_score"]), reverse=True)
    api_key, llm_model, base_url = _resolve_llm_target(explainer_mode)

    output_results = []
    passed_count = 0
    for idx, (resume, res) in enumerate(items):
        passed = res["rule_res"].passed
        if passed:
            passed_count += 1
        explanation = (
            generate_hr_explanation(
                cv_text=res["anon_text"],
                jd_text=jd_text,
                matched_skills=res["rule_res"].matched_skills,
                missing_skills=res["rule_res"].missing_skills,
                api_key=api_key if idx < 5 and passed else "",
                model=llm_model,
                base_url=base_url if idx < 5 and passed else "",
            )
            if passed
            else {"summary": res["rule_res"].reject_reason, "interview_questions": []}
        )
        ScreeningResult.objects.create(
            session=session,
            resume=resume,
            passed_rules=passed,
            reject_reason=res["rule_res"].reject_reason,
            tfidf_score=res["scores"]["tfidf_score"],
            semantic_score=res["scores"]["semantic_score"],
            rule_score=res["scores"]["rule_score"],
            final_score=res["scores"]["final_score"],
            matched_skills=res["rule_res"].matched_skills,
            missing_skills=res["rule_res"].missing_skills,
            explanation=explanation,
        )
        output_results.append(
            {
                "resume_id": resume.id,
                "filename": resume.filename,
                "detected_industry": resume.detected_industry,
                "years_of_exp": resume.years_of_exp,
                "passed_rules": passed,
                "reject_reason": res["rule_res"].reject_reason,
                "scores": res["scores"],
                "matched_skills": res["rule_res"].matched_skills,
                "missing_skills": res["rule_res"].missing_skills,
                "explanation": explanation,
                "source_type": res["source_type"],
                "ocr_engine": res["ocr_engine"],
            }
        )

    return {
        "session_id": session.id,
        "job_title": job.title,
        "required_skills": skills,
        "total_cvs": len(items),
        "passed_count": passed_count,
        "results": output_results,
    }


def get_screening_history() -> list[dict]:
    sessions = ScreeningSession.objects.select_related("job").annotate(
        total_cvs=Count("results"),
        passed_count=Count("results", filter=Q(results__passed_rules=True)),
    ).order_by("-created_at")[:50]
    return [
        {
            "session_id": s.id,
            "job_title": s.job.title,
            "total_cvs": s.total_cvs,
            "passed_count": s.passed_count,
            "created_at": s.created_at,
        }
        for s in sessions
    ]


def get_screening_session_detail(session_id: int) -> dict | None:
    session = ScreeningSession.objects.select_related("job").filter(id=session_id).first()
    if not session:
        return None
    results = list(session.results.select_related("resume").all())
    passed_count = sum(1 for r in results if r.passed_rules)
    return {
        "session_id": session.id,
        "job_title": session.job.title,
        "required_skills": session.job.required_skills,
        "total_cvs": len(results),
        "passed_count": passed_count,
        "results": [
            {
                "resume_id": r.resume.id,
                "filename": r.resume.filename,
                "detected_industry": r.resume.detected_industry,
                "years_of_exp": r.resume.years_of_exp,
                "passed_rules": r.passed_rules,
                "reject_reason": r.reject_reason,
                "scores": {
                    "tfidf_score": r.tfidf_score,
                    "semantic_score": r.semantic_score,
                    "rule_score": r.rule_score,
                    "final_score": r.final_score,
                },
                "matched_skills": r.matched_skills,
                "missing_skills": r.missing_skills,
                "explanation": r.explanation,
            }
            for r in results
        ],
    }


def _is_ollama_running() -> bool:
    import urllib.request

    base = settings.OLLAMA_BASE_URL.replace("/v1", "").rstrip("/")
    try:
        with urllib.request.urlopen(f"{base}/api/tags", timeout=0.5) as resp:
            return resp.status == 200
    except Exception:
        return False


def get_ai_models_status() -> dict:
    import json
    from .ai.classifier import DEFAULT_MODEL_PATH
    from .ai.train_classifier import METRICS_OUT

    metrics = {}
    if METRICS_OUT.exists():
        metrics = json.loads(METRICS_OUT.read_text(encoding="utf-8"))

    total_resumes = Resume.objects.count()
    verified_resumes = Resume.objects.filter(is_verified=True).count()
    image_resumes = Resume.objects.filter(source_type__in=["image", "pdf_scan"]).count()
    ollama_up = _is_ollama_running()
    gpu_worker = check_gpu_worker_health()
    return {
        "embedding_model": settings.EMBEDDING_MODEL,
        "reranker_model": settings.RERANKER_MODEL,
        "llm_configured": bool(settings.LLM_API_KEY),
        "llm_model": settings.LLM_MODEL if settings.LLM_API_KEY else "Rule-based fallback (chưa đặt API key)",
        "ollama_running": ollama_up,
        "ollama_model": settings.OLLAMA_MODEL,
        "gpu_worker": gpu_worker,
        "available_embedding_models": [
            {"id": "paraphrase-multilingual-MiniLM-L12-v2", "label": "MiniLM-L12 Đa ngữ (Nhanh, mặc định)"},
            {"id": "intfloat/multilingual-e5-small", "label": "Multilingual-E5 Small (Cân bằng)"},
            {"id": "BAAI/bge-m3", "label": "BGE-M3 Đa ngữ (Chính xác cao, nặng)"},
            {"id": "tfidf-only", "label": "TF-IDF Thuần (Siêu nhanh, chỉ từ khóa)"},
        ],
        "available_explainers": [
            {"id": "rule", "label": "Rule-based (0đ, tức thì)"},
            {"id": "ollama", "label": f"Ollama Local ({settings.OLLAMA_MODEL})"},
            {"id": "cloud", "label": f"Cloud LLM ({settings.LLM_MODEL})"},
        ],
        "classifier_ready": DEFAULT_MODEL_PATH.exists(),
        "classifier_metrics": metrics,
        "db_stats": {
            "total_resumes": total_resumes,
            "verified_resumes": verified_resumes,
            "image_resumes": image_resumes,
        },
    }


def export_vision_dataset(verified_only: bool = True, limit: int = 200) -> dict:
    """Xuất dataset ảnh CV (ảnh base64 + text + JSON cấu trúc + ngành) cho máy GPU fine-tune."""
    qs = Resume.objects.filter(source_type__in=["image", "pdf_scan"]).exclude(file="")
    if verified_only:
        qs = qs.filter(is_verified=True)

    seen_hashes: set[str] = set()
    samples: list[dict] = []
    for r in qs.order_by("-uploaded_at")[:limit]:
        if r.file_hash and r.file_hash in seen_hashes:
            continue
        if r.file_hash:
            seen_hashes.add(r.file_hash)
        try:
            with r.file.open("rb") as f:
                img_b64 = base64.b64encode(f.read()).decode("ascii")
        except Exception:
            continue
        samples.append(
            {
                "resume_id": r.id,
                "filename": r.filename,
                "source_type": r.source_type,
                "detected_industry": r.detected_industry,
                "years_of_exp": r.years_of_exp,
                "raw_text": r.raw_text,
                "structured_data": r.structured_data,
                "is_verified": r.is_verified,
                "image_base64": img_b64,
            }
        )
    return {"count": len(samples), "verified_only": verified_only, "samples": samples}


def trigger_remote_gpu_train(backend_public_url: str = "") -> dict:
    """Gửi lệnh kích hoạt job fine-tune trên máy GPU Worker."""
    import httpx

    worker_url = getattr(settings, "AI_GPU_WORKER_URL", "").strip().rstrip("/")
    if not worker_url:
        return {"ok": False, "detail": "Chưa cấu hình AI_GPU_WORKER_URL."}

    headers = {}
    api_key = getattr(settings, "AI_GPU_API_KEY", "").strip()
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                f"{worker_url}/train",
                json={"backend_url": backend_public_url} if backend_public_url else {},
                headers=headers,
            )
            resp.raise_for_status()
            return {"ok": True, **resp.json()}
    except Exception as exc:
        return {"ok": False, "detail": f"Không gọi được GPU Worker: {exc}"}


def retrain_classifier_from_db() -> dict:
    import pandas as pd
    from .ai.classifier import _load_classifier
    from .ai.train_classifier import DEFAULT_CSV, train_and_compare

    verified = Resume.objects.filter(is_verified=True).exclude(detected_industry="")
    rows = [
        {"text": r.anonymized_text.strip(), "industry": r.detected_industry.strip()}
        for r in verified
        if len(r.anonymized_text.strip()) >= 100
    ]
    if not rows:
        return {"ok": False, "detail": "Chưa có CV nào được duyệt (is_verified=True, >=100 ký tự) trong DB."}

    real_csv = Path(settings.BASE_DIR) / "data" / "real_cvs.csv"
    pd.DataFrame(rows).to_csv(real_csv, index=False, encoding="utf-8")
    summary = train_and_compare(dataset_csv=DEFAULT_CSV, extra_csv=real_csv)
    _load_classifier.cache_clear()
    return {"ok": True, "added_rows": len(rows), "summary": summary}


def _answer_client_chat(q: str, explainer_mode: str, user=None) -> dict:
    """Trợ lý KAL dành cho Ứng viên / Khách truy cập (không lộ dữ liệu nội bộ HR)."""
    last_cand = (
        CandidateAnalysis.objects.filter(user=user).first()
        if (user is not None and user.is_authenticated)
        else None
    )
    context_lines = [
        "- Nền tảng: KCV (AI-UTH Talent Solutions) - Sàng lọc & Tối ưu CV bằng AI.",
        "- Vị trí đang tuyển: Nhân viên Full-Time (CNTT/IT, Vận hành & Dữ liệu, Hỗ trợ Tuyển dụng), thu nhập lên đến 15 triệu đồng/tháng.",
        "- Định dạng CV hỗ trợ: .pdf, .docx, .txt và ảnh chụp CV (.png, .jpg, .webp qua Vision AI).",
        "- Cách chấm điểm ATS: Tổng hợp Ngữ nghĩa (Sentence-BERT), Kỹ năng & Kinh nghiệm (Rule Engine), và Từ khóa (TF-IDF). Tự động ẩn Email/SĐT (PII).",
        "- Liên hệ tuyển dụng: Hotline 0943 871 327 | Email hello@reallygreatsite.com (Thứ 2 - Thứ 6, 08:30 - 17:30).",
    ]
    if last_cand:
        context_lines.append(
            f"- CV gần nhất của ứng viên: {last_cand.filename} | Ngành: {last_cand.detected_industry} | "
            f"Điểm ATS: {last_cand.scores.get('final_score', 0)}% | Thiếu: {last_cand.missing_skills}."
        )

    api_key, llm_model, base_url = _resolve_llm_target(explainer_mode)
    if api_key or base_url:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=api_key or "ollama", base_url=base_url or None, timeout=30.0)
            res = client.chat.completions.create(
                model=llm_model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "Bạn là KAL, trợ lý tuyển dụng & tối ưu CV của KCV dành cho ứng viên. "
                            "Trả lời thân thiện, ngắn gọn bằng tiếng Việt dựa trên thông tin sau:\n"
                            + "\n".join(context_lines)
                        ),
                    },
                    {"role": "user", "content": q},
                ],
                max_tokens=400,
            )
            reply = (res.choices[0].message.content or "").strip()
            if reply:
                return {"reply": reply, "source": llm_model, "audience": "client"}
        except Exception:
            pass

    lower = q.lower()
    if any(k in lower for k in ("tuyển", "vị trí", "việc", "lương", "thu nhập", "full-time", "fulltime")):
        return {
            "reply": (
                "KCV đang tuyển **Nhân viên Full-Time** (Khối Công nghệ/IT, Vận hành & Dữ liệu, Hỗ trợ Tuyển dụng) "
                "với thu nhập lên đến **15 triệu đồng/tháng**.\n"
                "Bạn có thể bấm **Đăng ký** để tải CV lên cho AI chấm độ phù hợp ngay!"
            ),
            "source": "rule",
            "audience": "client",
        }
    if any(k in lower for k in ("định dạng", "file", "pdf", "ảnh", "jpg", "png", "docx", "nộp")):
        return {
            "reply": (
                "Hệ thống hỗ trợ tải CV định dạng **.pdf, .docx, .txt** và **ảnh chụp CV (.png, .jpg, .webp)**.\n"
                "Với ảnh CV hoặc PDF scan, Vision AI sẽ tự động đọc theo đúng bố cục cột để chấm điểm."
            ),
            "source": "rule",
            "audience": "client",
        }
    if any(k in lower for k in ("ats", "chấm", "điểm", "tính", "bảo mật", "pii")):
        return {
            "reply": (
                "Điểm ATS được tổng hợp từ 3 tầng: **Ngữ nghĩa (Sentence-BERT)**, **Kỹ năng & Kinh nghiệm**, và **Từ khóa (TF-IDF)**.\n"
                "Email và Số điện thoại trên CV được tự động che (ẩn PII) trước khi chấm điểm để đảm bảo công bằng."
            ),
            "source": "rule",
            "audience": "client",
        }
    if any(k in lower for k in ("liên hệ", "hotline", "email", "hỗ trợ", "tư vấn", "địa chỉ")):
        return {
            "reply": (
                "Bạn có thể liên hệ trực tiếp bộ phận tuyển dụng KCV qua:\n"
                "• Hotline: **0943 871 327**\n"
                "• Email: **hello@reallygreatsite.com**\n"
                "• Giờ làm việc: Thứ 2 – Thứ 6 (08:30 – 17:30)."
            ),
            "source": "rule",
            "audience": "client",
        }
    if last_cand:
        missing = ", ".join(last_cand.missing_skills) if last_cand.missing_skills else "không đáng kể"
        return {
            "reply": (
                f"CV gần nhất của bạn là **{last_cand.filename}** (Điểm ATS: {last_cand.scores.get('final_score', 0)}%).\n"
                f"Kỹ năng còn thiếu: {missing}."
            ),
            "source": "rule",
            "audience": "client",
        }
    return {
        "reply": (
            "Xin chào! Tôi là **KAL**, trợ lý hỗ trợ ứng viên của KCV.\n"
            "Bạn có thể hỏi tôi về **vị trí đang tuyển**, **định dạng CV hỗ trợ (PDF/Ảnh)**, **cách tính điểm ATS** hoặc **liên hệ tuyển dụng**."
        ),
        "source": "rule",
        "audience": "client",
    }


def answer_assistant_chat(message: str, explainer_mode: str = "auto", user=None, audience: str = "auto") -> dict:
    """Trả lời chatbot phân tách 2 chế độ: admin (HR) và client (ứng viên/khách)."""
    q = message.strip()
    if not q:
        return {"reply": "Bạn hãy nhập câu hỏi để tôi hỗ trợ.", "source": "rule"}

    is_admin = bool(
        user is not None
        and user.is_authenticated
        and getattr(user, "role", "") == "HR"
        and audience != "client"
    )
    if not is_admin:
        return _answer_client_chat(q, explainer_mode=explainer_mode, user=user)

    last_cand = CandidateAnalysis.objects.first()
    last_hr = ScreeningSession.objects.select_related("job").order_by("-created_at").first()
    hr_top = (
        list(last_hr.results.select_related("resume").all()[:3])
        if last_hr
        else []
    )
    total_resumes = Resume.objects.count()
    verified_resumes = Resume.objects.filter(is_verified=True).count()

    context_lines = [
        f"- Kho CV: {total_resumes} CV ({verified_resumes} đã duyệt nhãn).",
        f"- Model Embedding: {settings.EMBEDDING_MODEL}.",
    ]
    if last_cand:
        context_lines.append(
            f"- CV quét gần nhất: {last_cand.filename} | Ngành: {last_cand.detected_industry} | "
            f"Điểm ATS: {last_cand.scores.get('final_score', 0)}% | "
            f"Khớp: {last_cand.matched_skills} | Thiếu: {last_cand.missing_skills}."
        )
    if last_hr:
        top_str = "; ".join(
            f"{r.resume.filename} ({r.final_score}%, {'Đạt' if r.passed_rules else 'Loại'})"
            for r in hr_top
        )
        context_lines.append(f"- Đợt lọc HR gần nhất (#{last_hr.id} - {last_hr.job.title}): {top_str or 'chưa có kết quả'}.")

    context_text = "\n".join(context_lines)
    api_key, llm_model, base_url = _resolve_llm_target(explainer_mode)
    if api_key or base_url:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=api_key or "ollama", base_url=base_url or None, timeout=30.0)
            res = client.chat.completions.create(
                model=llm_model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "Bạn là trợ lý AI quản trị HR của hệ thống KCV. Trả lời ngắn gọn, thực tế bằng tiếng Việt "
                            "dựa trên dữ liệu hệ thống sau (không bịa thêm số liệu):\n" + context_text
                        ),
                    },
                    {"role": "user", "content": q},
                ],
                max_tokens=450,
            )
            reply = (res.choices[0].message.content or "").strip()
            if reply:
                return {"reply": reply, "source": llm_model, "audience": "admin"}
        except Exception:
            pass

    lower = q.lower()
    if any(k in lower for k in ("model", "mô hình", "ai", "train")):
        return {
            "reply": f"Hệ thống đang dùng Embedding `{settings.EMBEDDING_MODEL}` kết hợp `TF-IDF` và bộ phân loại `LinearSVC` (file `.pkl`). Hiện DB có {total_resumes} CV ({verified_resumes} CV đã duyệt sẵn sàng retrain).",
            "source": "rule",
            "audience": "admin",
        }
    if any(k in lower for k in ("hr", "đợt lọc", "ứng viên", "xếp hạng", "top")) and last_hr:
        top_str = "\n".join(
            f"• {r.resume.filename}: {r.final_score}% ({'Đạt' if r.passed_rules else 'Loại'})"
            for r in hr_top
        )
        return {
            "reply": f"Đợt lọc HR gần nhất là **#{last_hr.id} – {last_hr.job.title}**:\n{top_str or 'Chưa có CV nào.'}",
            "source": "rule",
            "audience": "admin",
        }
    if last_cand:
        missing = ", ".join(last_cand.missing_skills) if last_cand.missing_skills else "không đáng kể"
        tips = " ".join(last_cand.tips[:2]) if last_cand.tips else ""
        return {
            "reply": (
                f"CV quét gần nhất là **{last_cand.filename}** (Ngành: {last_cand.detected_industry}, "
                f"Điểm ATS: {last_cand.scores.get('final_score', 0)}%).\n"
                f"Kỹ năng còn thiếu: {missing}.\n"
                f"Gợi ý: {tips}"
            ),
            "source": "rule",
            "audience": "admin",
        }
    return {
        "reply": f"Hiện hệ thống có {total_resumes} CV trong kho. Bạn có thể tải CV lên mục 'Lọc & Xếp hạng CV' để tôi phân tích chi tiết hơn.",
        "source": "rule",
        "audience": "admin",
    }


def get_benchmark_report(base_dir: Path, rerun: bool = False) -> dict:
    return load_or_run_benchmark(base_dir=base_dir, rerun=rerun)
