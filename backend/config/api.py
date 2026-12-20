from ninja import NinjaAPI
from apps.accounts.api import router as accounts_router
from apps.screening.api import router as screening_router

api = NinjaAPI(
    title="AI Resume Screening & CV Optimization API",
    version="0.1.0",
    description="API lọc, chấm điểm, xếp hạng CV đa ngành và benchmark mô hình AI.",
)

api.add_router("/auth", accounts_router, tags=["Accounts"])
api.add_router("/", screening_router, tags=["Screening & Benchmark"])
