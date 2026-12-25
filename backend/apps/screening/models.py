from django.conf import settings
from django.db import models


class JobDescription(models.Model):
    title = models.CharField(max_length=255)
    raw_text = models.TextField()
    required_skills = models.JSONField(default=list)
    min_years_exp = models.FloatField(default=0.0)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.title


class Resume(models.Model):
    filename = models.CharField(max_length=255)
    file = models.FileField(upload_to="resumes/", null=True, blank=True)
    file_hash = models.CharField(max_length=64, blank=True, default="", db_index=True)
    source_type = models.CharField(max_length=20, blank=True, default="text")
    raw_text = models.TextField()
    anonymized_text = models.TextField()
    structured_data = models.JSONField(default=dict, blank=True)
    ocr_confidence = models.FloatField(default=0.0)
    ocr_engine = models.CharField(max_length=64, blank=True, default="")
    detected_industry = models.CharField(max_length=100, blank=True, default="")
    years_of_exp = models.FloatField(default=0.0)
    is_verified = models.BooleanField(default=False, help_text="Đánh dấu đã duyệt nhãn để dùng train lại AI")
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.filename


class ScreeningSession(models.Model):
    job = models.ForeignKey(JobDescription, on_delete=models.CASCADE, related_name="sessions")
    weights = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class ScreeningResult(models.Model):
    session = models.ForeignKey(ScreeningSession, on_delete=models.CASCADE, related_name="results")
    resume = models.ForeignKey(Resume, on_delete=models.CASCADE)
    passed_rules = models.BooleanField(default=True)
    reject_reason = models.CharField(max_length=255, blank=True, default="")
    tfidf_score = models.FloatField(default=0.0)
    semantic_score = models.FloatField(default=0.0)
    rule_score = models.FloatField(default=0.0)
    final_score = models.FloatField(default=0.0)
    matched_skills = models.JSONField(default=list)
    missing_skills = models.JSONField(default=list)
    explanation = models.JSONField(default=dict)

    class Meta:
        ordering = ["-passed_rules", "-final_score"]


class CandidateAnalysis(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    filename = models.CharField(max_length=255)
    jd_preview = models.CharField(max_length=200, blank=True, default="")
    detected_industry = models.CharField(max_length=100, blank=True, default="")
    years_of_exp = models.FloatField(default=0.0)
    passed_rules = models.BooleanField(default=True)
    reject_reason = models.CharField(max_length=255, blank=True, default="")
    scores = models.JSONField(default=dict)
    matched_skills = models.JSONField(default=list)
    missing_skills = models.JSONField(default=list)
    tips = models.JSONField(default=list)
    warning = models.CharField(max_length=255, blank=True, default="")
    source_type = models.CharField(max_length=20, blank=True, default="text")
    ocr_preview = models.TextField(blank=True, default="")
    structured_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
