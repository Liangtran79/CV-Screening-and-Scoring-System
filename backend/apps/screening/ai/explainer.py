import json


def generate_candidate_tips(
    cv_text: str,
    jd_text: str,
    missing_skills: list[str],
    api_key: str = "",
    model: str = "gpt-4o-mini",
) -> list[str]:
    """Gợi ý cải thiện CV cho ứng viên (dùng LLM nếu có API key, fallback rule-based nếu chưa có)."""
    if not api_key:
        tips = []
        if missing_skills:
            tips.append(f"Bổ sung hoặc làm rõ các kỹ năng/từ khóa đang thiếu: {', '.join(missing_skills[:6])}.")
        tips.append("Lượng hóa kết quả công việc bằng số liệu cụ thể (VD: tăng 20% hiệu suất, xử lý 50 hồ sơ/ngày).")
        if len(cv_text) < 300:
            tips.append("Nội dung CV còn ngắn, nên trình bày rõ từng dự án/kinh nghiệm theo vai trò và kết quả đạt được.")
        return tips

    from openai import OpenAI

    client = OpenAI(api_key=api_key)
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
    return data.get("tips", [])


def generate_hr_explanation(
    cv_text: str,
    jd_text: str,
    matched_skills: list[str],
    missing_skills: list[str],
    api_key: str = "",
    model: str = "gpt-4o-mini",
) -> dict:
    """Giải thích ứng viên cho HR + sinh câu hỏi phỏng vấn (chỉ gọi LLM cho Top N khi có API key)."""
    if not api_key:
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

    from openai import OpenAI

    client = OpenAI(api_key=api_key)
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
    return json.loads(res.choices[0].message.content or "{}")
