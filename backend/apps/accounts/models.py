from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        HR = "HR", "HR / Recruiter"
        CANDIDATE = "CANDIDATE", "Candidate"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CANDIDATE)
