from django.conf import settings
from ninja import File, Form, Router, UploadedFile
from .schemas import BenchmarkOut, CandidateAnalyzeOut, HrScreenOut, ScreeningHistoryItem
from .services import (
    analyze_single_cv,
    get_ai_models_status,
    get_benchmark_report,
    get_screening_history,
    get_screening_session_detail,
    retrain_classifier_from_db,
    screen_batch_cvs,
)

router = Router()


@router.post("/candidate/analyze", response=CandidateAnalyzeOut)
def candidate_analyze(
    request,
    cv_file: UploadedFile = File(...),
    jd_text: str = Form(...),
    min_years_exp: float = Form(0.0),
    required_skills: str = Form(""),
    embedding_model: str = Form(""),
    explainer_mode: str = Form("auto"),
):
    skills_list = [s.strip() for s in required_skills.split(",") if s.strip()]
    return analyze_single_cv(
        filename=cv_file.name,
        file_bytes=cv_file.read(),
        jd_text=jd_text,
        min_years_exp=min_years_exp,
        required_skills=skills_list,
        embedding_model=embedding_model,
        explainer_mode=explainer_mode,
    )


@router.post("/hr/screen", response=HrScreenOut)
def hr_screen(
    request,
    job_title: str = Form(...),
    jd_text: str = Form(...),
    min_years_exp: float = Form(0.0),
    required_skills: str = Form(""),
    semantic_weight: float = Form(0.5),
    skill_weight: float = Form(0.35),
    tfidf_weight: float = Form(0.15),
    embedding_model: str = Form(""),
    explainer_mode: str = Form("auto"),
    cv_files: list[UploadedFile] = File(...),
):
    skills_list = [s.strip() for s in required_skills.split(",") if s.strip()]
    files_payload = [(f.name, f.read()) for f in cv_files]
    return screen_batch_cvs(
        job_title=job_title,
        jd_text=jd_text,
        min_years_exp=min_years_exp,
        required_skills=skills_list,
        weights={"semantic": semantic_weight, "skill": skill_weight, "tfidf": tfidf_weight},
        files_payload=files_payload,
        user=request.user if request.user.is_authenticated else None,
        embedding_model=embedding_model,
        explainer_mode=explainer_mode,
    )


@router.get("/hr/history", response=list[ScreeningHistoryItem])
def hr_history(request):
    return get_screening_history()


@router.get("/hr/history/{session_id}", response={200: HrScreenOut, 404: dict})
def hr_history_detail(request, session_id: int):
    detail = get_screening_session_detail(session_id)
    if not detail:
        return 404, {"detail": "Không tìm thấy phiên sàng lọc."}
    return 200, detail


@router.get("/benchmark", response=BenchmarkOut)
def benchmark(request, rerun: bool = False):
    return get_benchmark_report(base_dir=settings.BASE_DIR, rerun=rerun)


@router.get("/ai/status")
def ai_status(request):
    return get_ai_models_status()


@router.post("/ai/retrain")
def ai_retrain(request):
    return retrain_classifier_from_db()
