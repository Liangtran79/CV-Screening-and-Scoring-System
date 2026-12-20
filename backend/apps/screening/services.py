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


def _score_cv_against_jd(
    filename: str,
    file_bytes: bytes,
    jd_text: str,
    min_years_exp: float,
    skills: list[str],
    weights: dict[str, float],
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

    tfidf = tfidf_score(anon_text, jd_text) if anon_text else 0.0
    sem = semantic_score(anon_text, jd_text, settings.EMBEDDING_MODEL) if anon_text else 0.0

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
) -> dict:
    skills = required_skills or extract_skills_from_jd(jd_text)
    res = _score_cv_against_jd(
        filename, file_bytes, jd_text, min_years_exp, skills, {"semantic": 0.5, "skill": 0.35, "tfidf": 0.15}
    )
    tips = generate_candidate_tips(
        cv_text=res["anon_text"],
        jd_text=jd_text,
        missing_skills=res["rule_res"].missing_skills,
        api_key=settings.LLM_API_KEY,
        model=settings.LLM_MODEL,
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
        res = _score_cv_against_jd(filename, file_bytes, jd_text, min_years_exp, skills, weights)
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
                api_key=settings.LLM_API_KEY if idx < 5 and passed else "",
                model=settings.LLM_MODEL,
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


def get_benchmark_report(base_dir: Path, rerun: bool = False) -> dict:
    return load_or_run_benchmark(base_dir=base_dir, rerun=rerun)
