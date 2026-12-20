import { useEffect, useState } from "react";
import { fetchHrHistory, screenHrBatch } from "../api/client";

export default function HrDashboard() {
  const [jobTitle, setJobTitle] = useState("");
  const [jdText, setJdText] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [minYears, setMinYears] = useState(0);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchHrHistory().then(setHistory).catch(() => {});
  }, []);

  async function handleScreen(e) {
    e.preventDefault();
    if (!files.length || !jdText.trim()) return;
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("job_title", jobTitle || "Vị trí tuyển dụng");
      fd.append("jd_text", jdText);
      fd.append("required_skills", requiredSkills);
      fd.append("min_years_exp", String(minYears));
      for (const f of files) fd.append("cv_files", f);
      const data = await screenHrBatch(fd);
      setReport(data);
      fetchHrHistory().then(setHistory).catch(() => {});
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }

  const totalSessions = history.length;
  const currentTotal = report?.total_cvs ?? 0;
  const currentPassed = report?.passed_count ?? 0;
  const currentRejected = currentTotal - currentPassed;
  const avgScore =
    report?.results?.length
      ? (report.results.reduce((acc, r) => acc + r.scores.final_score, 0) / report.results.length).toFixed(1)
      : "0.0";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-sm text-slate-500 mb-2">CV đợt hiện tại</span>
          <strong className="text-[26px] font-bold text-[#1d4ed8]">{currentTotal}</strong>
          <small className="block text-xs text-slate-500 mt-1.5">{currentPassed} đạt điều kiện cứng</small>
        </div>
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] border-t-[3px] border-amber-500">
          <span className="block text-sm text-slate-500 mb-2">Không đạt điều kiện</span>
          <strong className="text-[26px] font-bold text-amber-700">{currentRejected}</strong>
          <small className="block text-xs text-slate-500 mt-1.5">Bị loại bởi Rule Engine</small>
        </div>
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-sm text-slate-500 mb-2">Điểm trung bình</span>
          <strong className="text-[26px] font-bold text-[#1d4ed8]">{avgScore}%</strong>
          <small className="block text-xs text-slate-500 mt-1.5">Semantic + Skill + TF-IDF</small>
        </div>
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-sm text-slate-500 mb-2">Phiên sàng lọc đã lưu</span>
          <strong className="text-[26px] font-bold text-[#1d4ed8]">{totalSessions}</strong>
          <small className="block text-xs text-slate-500 mt-1.5">Lưu trong SQLite</small>
        </div>
      </div>

      <form
        onSubmit={handleScreen}
        className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4"
      >
        <h2 className="text-lg font-bold text-slate-900">Sàng lọc & Xếp hạng lô CV</h2>
        <div className="grid md:grid-cols-3 gap-3">
          <input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            className="border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
            placeholder="Tên vị trí (VD: Backend Django)"
            required
          />
          <input
            value={requiredSkills}
            onChange={(e) => setRequiredSkills(e.target.value)}
            className="border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
            placeholder="Kỹ năng bắt buộc (cách dấu phẩy)"
          />
          <input
            type="number"
            step="0.5"
            min="0"
            value={minYears}
            onChange={(e) => setMinYears(e.target.value)}
            className="border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
            placeholder="Số năm kinh nghiệm tối thiểu"
          />
        </div>
        <textarea
          rows={4}
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          className="w-full border border-slate-300 rounded-[10px] p-3 text-sm focus:outline-none focus:border-blue-600"
          placeholder="Dán nội dung mô tả công việc (JD)..."
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.txt"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="text-sm"
            required
          />
          <button
            disabled={loading}
            className="px-4 py-2.5 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Đang chấm điểm..." : `Chấm điểm (${files.length} CV)`}
          </button>
        </div>
      </form>

      {report && (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <h2 className="text-lg font-bold text-slate-900 mb-3">
            Kết quả xếp hạng: {report.job_title}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                  <th className="p-3">#</th>
                  <th className="p-3">File CV</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Tổng điểm</th>
                  <th className="p-3">Semantic / Skill / TF-IDF</th>
                  <th className="p-3">Giải thích</th>
                </tr>
              </thead>
              <tbody>
                {report.results.map((r, i) => (
                  <tr key={r.resume_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3 font-medium text-slate-900">{r.filename}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                          r.passed_rules ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.passed_rules ? "Đạt" : "Loại"}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-[#1d4ed8]">{r.scores.final_score}%</td>
                    <td className="p-3 text-xs text-slate-600">
                      {r.scores.semantic_score}% / {r.scores.rule_score}% / {r.scores.tfidf_score}%
                    </td>
                    <td className="p-3 text-xs text-slate-700">{r.explanation?.summary || r.reject_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <h2 className="text-lg font-bold text-slate-900 mb-3">Phiên sàng lọc gần đây</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                  <th className="p-3">ID</th>
                  <th className="p-3">Vị trí tuyển dụng</th>
                  <th className="p-3">Đạt / Tổng CV</th>
                  <th className="p-3">Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 8).map((h) => (
                  <tr key={h.session_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3">#{h.session_id}</td>
                    <td className="p-3 font-medium">{h.job_title}</td>
                    <td className="p-3">
                      <span className="px-2.5 py-1 rounded-full text-xs bg-blue-50 text-blue-700 font-medium">
                        {h.passed_count} / {h.total_cvs}
                      </span>
                    </td>
                    <td className="p-3 text-xs text-slate-500">
                      {new Date(h.created_at).toLocaleString("vi-VN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
