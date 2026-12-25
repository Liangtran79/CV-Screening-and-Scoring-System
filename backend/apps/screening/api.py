from django.conf import settings
from ninja import File, Form, Router, Schema, UploadedFile
from .schemas import BenchmarkOut, CandidateAnalyzeOut, HrScreenOut, ScreeningHistoryItem
from .services import (
    analyze_single_cv,
    answer_assistant_chat,
    delete_candidate_history_item,
    delete_hr_session,
    export_vision_dataset,
    get_ai_models_status,
    get_benchmark_report,
    get_candidate_history,
    get_screening_history,
    get_screening_session_detail,
    retrain_classifier_from_db,
    screen_batch_cvs,
    trigger_remote_gpu_train,
    update_candidate_history_item,
    update_hr_session_title,
)

router = Router()


class CandidateHistoryUpdateIn(Schema):
    filename: str | None = None
    detected_industry: str | None = None


class HrSessionUpdateIn(Schema):
    job_title: str


class AiChatIn(Schema):
    message: str
    explainer_mode: str = "auto"
    audience: str = "auto"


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
        user=request.user if request.user.is_authenticated else None,
    )


@router.get("/candidate/history")
def candidate_history(request):
    return get_candidate_history(user=request.user if request.user.is_authenticated else None)


@router.patch("/candidate/history/{item_id}", response={200: dict, 404: dict})
def candidate_history_update(request, item_id: int, payload: CandidateHistoryUpdateIn):
    updated = update_candidate_history_item(item_id, payload.filename, payload.detected_industry)
    if not updated:
        return 404, {"detail": "Không tìm thấy bản ghi."}
    return 200, updated


@router.delete("/candidate/history/{item_id}", response={200: dict, 404: dict})
def candidate_history_delete(request, item_id: int):
    if not delete_candidate_history_item(item_id):
        return 404, {"detail": "Không tìm thấy bản ghi."}
    return 200, {"ok": True}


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


@router.patch("/hr/history/{session_id}", response={200: dict, 404: dict})
def hr_history_update(request, session_id: int, payload: HrSessionUpdateIn):
    updated = update_hr_session_title(session_id, payload.job_title)
    if not updated:
        return 404, {"detail": "Không tìm thấy phiên sàng lọc."}
    return 200, updated


@router.delete("/hr/history/{session_id}", response={200: dict, 404: dict})
def hr_history_delete(request, session_id: int):
    if not delete_hr_session(session_id):
        return 404, {"detail": "Không tìm thấy phiên sàng lọc."}
    return 200, {"ok": True}


@router.get("/benchmark", response=BenchmarkOut)
def benchmark(request, rerun: bool = False):
    return get_benchmark_report(base_dir=settings.BASE_DIR, rerun=rerun)


@router.get("/ai/status")
def ai_status(request):
    return get_ai_models_status()


@router.post("/ai/retrain")
def ai_retrain(request):
    return retrain_classifier_from_db()


@router.get("/ai/vision-dataset", response={200: dict, 403: dict})
def ai_vision_dataset(request, verified_only: bool = True, limit: int = 200):
    expected_key = getattr(settings, "AI_GPU_API_KEY", "").strip()
    auth_header = request.headers.get("Authorization", "")
    token_ok = bool(expected_key and auth_header == f"Bearer {expected_key}")
    if not (token_ok or request.user.is_authenticated):
        return 403, {"detail": "Cần đăng nhập HR hoặc cung cấp AI_GPU_API_KEY hợp lệ."}
    return 200, export_vision_dataset(verified_only=verified_only, limit=limit)


@router.post("/ai/gpu-train")
def ai_gpu_train(request):
    return trigger_remote_gpu_train()


@router.post("/ai/chat")
def ai_chat(request, payload: AiChatIn):
    return answer_assistant_chat(
        message=payload.message,
        explainer_mode=payload.explainer_mode,
        user=request.user if request.user.is_authenticated else None,
        audience=payload.audience,
    )
