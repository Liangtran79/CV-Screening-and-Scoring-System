import { useState } from "react";
import { analyzeCandidate } from "../api/client";

export default function CandidatePage() {
  const [file, setFile] = useState(null);
  const [jdText, setJdText] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [minYears, setMinYears] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file || !jdText.trim()) return;
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("cv_file", file);
      fd.append("jd_text", jdText);
      fd.append("required_skills", requiredSkills);
      fd.append("min_years_exp", String(minYears));
      setResult(await analyzeCandidate(fd));
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <h2 className="text-base font-semibold">Kiểm tra độ khớp CV với JD</h2>
        <div>
          <label className="block text-sm font-medium mb-1">Tải lên CV (.pdf, .docx, .txt)</label>
          <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Nội dung JD</label>
          <textarea rows={6} value={jdText} onChange={(e) => setJdText(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="Dán mô tả công việc vào đây..." required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Kỹ năng bắt buộc (cách nhau dấu phẩy)</label>
            <input value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="Python, Django, SQL" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Kinh nghiệm tối thiểu (năm)</label>
            <input type="number" step="0.5" min="0" value={minYears} onChange={(e) => setMinYears(e.target.value)} className="w-full border rounded-lg p-2 text-sm" />
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="w-full py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
          {loading ? "Đang phân tích..." : "Phân tích CV"}
        </button>
      </form>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-base font-semibold mb-3">Kết quả phân tích</h2>
        {!result ? (
          <p className="text-sm text-slate-500">Tải CV và nhập JD để xem điểm ATS, Skill Gap và gợi ý cải thiện.</p>
        ) : (
          <div className="space-y-3 text-sm">
            {result.warning && <div className="p-2 bg-amber-50 text-amber-800 rounded">{result.warning}</div>}
            <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-lg">
              <span className="font-medium">Điểm tổng hợp</span>
              <span className="text-2xl font-bold text-indigo-700">{result.scores.final_score}%</span>
            </div>
            <p>Ngành dự đoán: <b>{result.detected_industry}</b> · Kinh nghiệm tách được: <b>{result.years_of_exp} năm</b></p>
            <p>Trạng thái điều kiện cứng: <b className={result.passed_rules ? "text-emerald-600" : "text-red-600"}>{result.passed_rules ? "Đạt" : result.reject_reason}</b></p>
            <div>
              <p className="font-medium">Kỹ năng khớp:</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {result.matched_skills.map((s) => <span key={s} className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-xs">{s}</span>)}
              </div>
            </div>
            <div>
              <p className="font-medium">Kỹ năng còn thiếu (Skill Gap):</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {result.missing_skills.map((s) => <span key={s} className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded text-xs">{s}</span>)}
              </div>
            </div>
            <div>
              <p className="font-medium">Gợi ý cải thiện:</p>
              <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-700">
                {result.tips.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
