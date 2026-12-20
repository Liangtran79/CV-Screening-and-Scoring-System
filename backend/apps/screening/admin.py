from django.contrib import admin
from .models import JobDescription, Resume, ScreeningResult, ScreeningSession


@admin.register(JobDescription)
class JobDescriptionAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "min_years_exp", "created_at")


@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
    list_display = ("id", "filename", "detected_industry", "years_of_exp", "uploaded_at")


@admin.register(ScreeningSession)
class ScreeningSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "job", "created_at")


@admin.register(ScreeningResult)
class ScreeningResultAdmin(admin.ModelAdmin):
    list_display = ("id", "session", "resume", "passed_rules", "final_score")
    list_filter = ("passed_rules",)
