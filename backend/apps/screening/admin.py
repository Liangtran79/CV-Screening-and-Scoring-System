from django.contrib import admin
from .models import JobDescription, Resume, ScreeningResult, ScreeningSession


@admin.register(JobDescription)
class JobDescriptionAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "min_years_exp", "created_at")


@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
    list_display = ("id", "filename", "detected_industry", "is_verified", "years_of_exp", "uploaded_at")
    list_editable = ("detected_industry", "is_verified")
    list_filter = ("is_verified", "detected_industry")


@admin.register(ScreeningSession)
class ScreeningSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "job", "created_at")


@admin.register(ScreeningResult)
class ScreeningResultAdmin(admin.ModelAdmin):
    list_display = ("id", "session", "resume", "passed_rules", "final_score")
    list_filter = ("passed_rules",)
