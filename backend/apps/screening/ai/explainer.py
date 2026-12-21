import json


def _rule_tips(cv_text: str, missing_skills: list[str]) -> list[str]:
    tips = []
    if missing_skills:
        tips.append(f"Bổ sung hoặc làm rõ các kỹ năng/từ khóa đang thiếu: {', '.join(missing_skills[:6])}.")
    tips.append("Lượng hóa kết quả công việc bằng số liệu cụ thể (VD: tăng 20% hiệu suất, xử lý 50 hồ sơ/ngày).")
    if len(cv_text) < 300:
        tips.append("Nội dung CV còn ngắn, nên trình bày rõ từng dự án/kinh nghiệm theo vai trò và kết quả đạt được.")
    return tips


def _rule_hr_explanation(matched_skills: list[str], missing_skills: list[str]) -> dict:
    return {
        "summary": f"Khớp {len(matched_skills)} kỹ năng ({', '.join(matched_skills[:5]) or 'không có'}). "
        f"Còn thiếu: {', '.join(missing_skills[:5]) or 'không đáng kể'}.",
        "interview_questions": [
            f"Hãy mô tả một dự án thực tế bạn đã áp dụng {matched_skills[0]}."
            if matched_skills
            else "Hãy chia sẻ kinh nghiệm liên quan nhất của bạn với vị trí này.",
            f"Bạn đã từng tiếp cận hoặc có kế hoạch bổ sung {missing_skills[0]} như thế nào?"
            if missing_skills
            else "Điểm khó nhất bạn từng xử lý trong công việc gần đây là gì?",
        ],
    }


def generate_candidate_tips(
    cv_text: str,
    jd_text: str,
    missing_skills: list[str],
    api_key: str = "",
    model: str = "gpt-4o-mini",
    base_url: str = "",
) -> list[str]:
    """Gợi ý cải thiện CV (hỗ trợ OpenAI / Ollama / fallback rule-based)."""
    if not api_key and not base_url:
        return _rule_tips(cv_text, missing_skills)

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key or "ollama", base_url=base_url or None, timeout=30.0)
        prompt = (
            "Dựa trên CV và JD sau, đưa ra tối đa 4 gợi ý ngắn gọn bằng tiếng Việt để ứng viên cải thiện CV. "
            "Không bịa kinh nghiệm. Trả về JSON dạng {\"tips\": [\"...\"]}.\n"
            f"Kỹ năng thiếu: {missing_skills}\nJD: {jd_text[:1500]}\nCV: {cv_text[:2000]}"
        )
        res = client.chat.completions.create(
            model=model,
            response_format={"type": "json_object"},
            messages=[{"role": "user", "content": prompt}],
            max_tokens=400,
        )
        data = json.loads(res.choices[0].message.content or "{}")
        return data.get("tips") or _rule_tips(cv_text, missing_skills)
    except Exception:
        return _rule_tips(cv_text, missing_skills)


def generate_hr_explanation(
    cv_text: str,
    jd_text: str,
    matched_skills: list[str],
    missing_skills: list[str],
    api_key: str = "",
    model: str = "gpt-4o-mini",
    base_url: str = "",
) -> dict:
    """Giải thích ứng viên cho HR + sinh câu hỏi phỏng vấn (OpenAI / Ollama / fallback rule-based)."""
    if not api_key and not base_url:
        return _rule_hr_explanation(matched_skills, missing_skills)

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key or "ollama", base_url=base_url or None, timeout=30.0)
        prompt = (
            "Đánh giá ngắn gọn mức độ phù hợp của CV với JD (trích dẫn ý trong CV, không bịa) và gợi ý 3 câu hỏi phỏng vấn. "
            "Trả về JSON: {\"summary\": \"...\", \"interview_questions\": [\"...\"]}.\n"
            f"JD: {jd_text[:1500]}\nCV: {cv_text[:2500]}"
        )
        res = client.chat.completions.create(
            model=model,
            response_format={"type": "json_object"},
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500,
        )
        data = json.loads(res.choices[0].message.content or "{}")
        if "summary" in data:
            return data
        return _rule_hr_explanation(matched_skills, missing_skills)
    except Exception:
        return _rule_hr_explanation(matched_skills, missing_skills)
