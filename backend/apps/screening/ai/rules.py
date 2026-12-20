import re
from dataclasses import dataclass


@dataclass
class RuleEvaluation:
    passed: bool
    reject_reason: str
    skill_score: float
    matched_skills: list[str]
    missing_skills: list[str]


def evaluate_hard_constraints(
    cv_text: str,
    cv_years: float,
    required_skills: list[str],
    min_years_exp: float = 0.0,
) -> RuleEvaluation:
    """Kiểm tra điều kiện cứng (năm kinh nghiệm) và tính độ phủ kỹ năng động từ JD."""
    lower_cv = cv_text.lower()
    matched: list[str] = []
    missing: list[str] = []

    for skill in required_skills:
        s = skill.strip()
        if not s:
            continue
        pattern = r"(?<!\w)" + re.escape(s.lower()) + r"(?!\w)"
        if re.search(pattern, lower_cv):
            matched.append(s)
        else:
            missing.append(s)

    total = len(matched) + len(missing)
    skill_score = (len(matched) / total) if total > 0 else 1.0

    if min_years_exp > 0 and cv_years < min_years_exp:
        return RuleEvaluation(
            passed=False,
            reject_reason=f"Không đạt kinh nghiệm tối thiểu: cần {min_years_exp} năm, CV có {cv_years} năm.",
            skill_score=skill_score,
            matched_skills=matched,
            missing_skills=missing,
        )

    if not cv_text.strip():
        return RuleEvaluation(
            passed=False,
            reject_reason="Không đọc được nội dung văn bản từ CV.",
            skill_score=0.0,
            matched_skills=[],
            missing_skills=required_skills,
        )

    return RuleEvaluation(
        passed=True,
        reject_reason="",
        skill_score=skill_score,
        matched_skills=matched,
        missing_skills=missing,
    )
