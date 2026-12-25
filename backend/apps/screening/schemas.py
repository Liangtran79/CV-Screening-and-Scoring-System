from datetime import datetime
from ninja import Schema
from pydantic import Field


class ScoreBreakdown(Schema):
    tfidf_score: float
    semantic_score: float
    rule_score: float
    final_score: float


class CandidateAnalyzeOut(Schema):
    filename: str
    detected_industry: str
    years_of_exp: float
    passed_rules: bool
    reject_reason: str = ""
    scores: ScoreBreakdown
    matched_skills: list[str]
    missing_skills: list[str]
    tips: list[str]
    warning: str = ""
    source_type: str = "text"
    ocr_preview: str = ""
    structured_data: dict = Field(default_factory=dict)


class RankedCandidateOut(Schema):
    resume_id: int
    filename: str
    detected_industry: str
    years_of_exp: float
    passed_rules: bool
    reject_reason: str = ""
    scores: ScoreBreakdown
    matched_skills: list[str]
    missing_skills: list[str]
    explanation: dict = Field(default_factory=dict)
    source_type: str = "text"
    ocr_engine: str = ""


class HrScreenOut(Schema):
    session_id: int
    job_title: str
    required_skills: list[str]
    total_cvs: int
    passed_count: int
    results: list[RankedCandidateOut]


class ScreeningHistoryItem(Schema):
    session_id: int
    job_title: str
    total_cvs: int
    passed_count: int
    created_at: datetime


class ModelMetricsOut(Schema):
    model_name: str
    precision_at_3: float
    precision_at_5: float
    avg_latency_ms: float


class ErrorCaseOut(Schema):
    pair_id: str
    expected_label: int
    predicted_score: float
    reason: str


class BenchmarkOut(Schema):
    dataset_size: int
    metrics: list[ModelMetricsOut]
    error_cases: list[ErrorCaseOut]
