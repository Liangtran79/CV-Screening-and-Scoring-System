from apps.screening.ai.parser import anonymize_pii, extract_skills_from_jd, extract_years_of_exp
from apps.screening.ai.rules import evaluate_hard_constraints


def test_anonymize_pii():
    raw = "Nguyễn Văn A - Email: anv@example.com - SĐT: 0912345678"
    cleaned = anonymize_pii(raw)
    assert "anv@example.com" not in cleaned
    assert "0912345678" not in cleaned
    assert "[EMAIL]" in cleaned and "[PHONE]" in cleaned


def test_extract_years_of_exp():
    assert extract_years_of_exp("Có 3.5 năm kinh nghiệm làm Backend") == 3.5
    assert extract_years_of_exp("2+ years experience in Marketing") == 2.0
    assert extract_years_of_exp("Sinh viên năm 1999") == 0.0


def test_extract_skills_and_hard_rules():
    jd = "Yêu cầu: Python, Django, PostgreSQL, Docker"
    skills = extract_skills_from_jd(jd)
    assert "Python" in skills and "Django" in skills

    res_pass = evaluate_hard_constraints(
        cv_text="3 năm làm Python và Django với PostgreSQL",
        cv_years=3.0,
        required_skills=["Python", "Django", "Docker"],
        min_years_exp=2.0,
    )
    assert res_pass.passed is True
    assert res_pass.matched_skills == ["Python", "Django"]
    assert res_pass.missing_skills == ["Docker"]

    res_fail = evaluate_hard_constraints(
        cv_text="1 năm làm Python",
        cv_years=1.0,
        required_skills=["Python"],
        min_years_exp=2.0,
    )
    assert res_fail.passed is False
    assert "tối thiểu" in res_fail.reject_reason
