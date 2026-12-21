from pathlib import Path
from django.conf import settings
from django.db.models import Count, Q
from .ai.classifier import predict_industry
from .ai.evaluate import load_or_run_benchmark
from .ai.explainer import generate_candidate_tips, generate_hr_explanation
from .ai.matchers import semantic_score, tfidf_score
from .ai.parser import anonymize_pii, extract_skills_from_jd, extract_text_from_bytes, extract_years_of_exp
from .ai.rules import evaluate_hard_constraints
from .models import JobDescription, Resume, ScreeningResult, ScreeningSession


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
    raw_text, warning = extract_text_from_bytes(filename, file_bytes)
    anon_text = anonymize_pii(raw_text)
    years = extract_years_of_exp(raw_text)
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
    }


def analyze_single_cv(
    filename: str,
    file_bytes: bytes,
    jd_text: str,
    min_years_exp: float,
    required_skills: list[str],
    embedding_model: str = "",
    explainer_mode: str = "auto",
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
    if len(res["anon_text"].strip()) >= 50:
        Resume.objects.create(
            filename=filename,
            raw_text=res["raw_text"],
            anonymized_text=res["anon_text"],
            detected_industry=res["industry"],
            years_of_exp=res["years"],
        )
    api_key, llm_model, base_url = _resolve_llm_target(explainer_mode)
    tips = generate_candidate_tips(
        cv_text=res["anon_text"],
        jd_text=jd_text,
        missing_skills=res["rule_res"].missing_skills,
        api_key=api_key,
        model=llm_model,
        base_url=base_url,
    )
    return {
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
    }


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
        resume = Resume.objects.create(
            filename=filename,
            raw_text=res["raw_text"],
            anonymized_text=res["anon_text"],
            detected_industry=res["industry"],
            years_of_exp=res["years"],
        )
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
    ollama_up = _is_ollama_running()
    return {
        "embedding_model": settings.EMBEDDING_MODEL,
        "reranker_model": settings.RERANKER_MODEL,
        "llm_configured": bool(settings.LLM_API_KEY),
        "llm_model": settings.LLM_MODEL if settings.LLM_API_KEY else "Rule-based fallback (chưa đặt API key)",
        "ollama_running": ollama_up,
        "ollama_model": settings.OLLAMA_MODEL,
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
        },
    }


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


def get_benchmark_report(base_dir: Path, rerun: bool = False) -> dict:
    return load_or_run_benchmark(base_dir=base_dir, rerun=rerun)
