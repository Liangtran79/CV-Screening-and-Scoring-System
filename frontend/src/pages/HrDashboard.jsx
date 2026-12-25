import { useEffect, useMemo, useState } from "react";
import { fetchHrHistory, fetchHrSession, screenHrBatch } from "../api/client";

function exportCsv(jobTitle, results) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const headers = [
    "Hạng",
    "File CV",
    "Ngành",
    "Năm KN",
    "Trạng thái",
    "Tổng điểm (%)",
    "Semantic (%)",
    "Skill (%)",
    "TF-IDF (%)",
    "Kỹ năng khớp",
    "Kỹ năng thiếu",
    "Ghi chú",
  ];
  const rows = results.map((r, i) => [
    i + 1,
    r.filename,
    r.detected_industry,
    r.years_of_exp,
    r.passed_rules ? "Đạt" : "Loại",
    r.scores.final_score,
    r.scores.semantic_score,
    r.scores.rule_score,
    r.scores.tfidf_score,
    (r.matched_skills || []).join("; "),
    (r.missing_skills || []).join("; "),
    r.explanation?.summary || r.reject_reason || "",
  ]);
  const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ket-qua-loc-cv-${(jobTitle || "hr").toLowerCase().replace(/\s+/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function HrDashboard({ onOpenHistory }) {
  const [jobTitle, setJobTitle] = useState("");
  const [jdText, setJdText] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [minYears, setMinYears] = useState(0);
  const [weights, setWeights] = useState({ semantic: 0.5, skill: 0.35, tfidf: 0.15 });
  const [embeddingModel, setEmbeddingModel] = useState(
    () => localStorage.getItem("ai_embedding_model") || "paraphrase-multilingual-MiniLM-L12-v2"
  );
  const [explainerMode, setExplainerMode] = useState(
    () => localStorage.getItem("ai_explainer_mode") || "rule"
  );
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const [filterStatus, setFilterStatus] = useState("all"); // all | passed | rejected
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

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
      fd.append("min_years_exp", String(minYears || 0));
      fd.append("semantic_weight", String(weights.semantic));
      fd.append("skill_weight", String(weights.skill));
      fd.append("tfidf_weight", String(weights.tfidf));
      fd.append("embedding_model", embeddingModel);
      fd.append("explainer_mode", explainerMode);
      for (const f of files) fd.append("cv_files", f);
      const data = await screenHrBatch(fd);
      setReport(data);
      setFilterStatus("all");
      setSearch("");
      fetchHrHistory().then(setHistory).catch(() => {});
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenSession(sessionId) {
    setError("");
    try {
      const data = await fetchHrSession(sessionId);
      setReport(data);
      setFilterStatus("all");
      setSearch("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Không tải được phiên sàng lọc cũ.");
    }
  }

  const filteredResults = useMemo(() => {
    if (!report?.results) return [];
    const q = search.trim().toLowerCase();
    return report.results
      .filter((r) =>
        filterStatus === "all" ? true : filterStatus === "passed" ? r.passed_rules : !r.passed_rules
      )
      .filter(
        (r) =>
          !q ||
          r.filename.toLowerCase().includes(q) ||
          (r.detected_industry || "").toLowerCase().includes(q)
      );
  }, [report, filterStatus, search]);

  const totalSessions = history.length;
  const currentTotal = report?.total_cvs ?? 0;
  const currentPassed = report?.passed_count ?? 0;
  const currentRejected = currentTotal - currentPassed;
  const avgScore = report?.results?.length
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
          <small className="block text-xs text-slate-500 mt-1.5">Bấm vào lịch sử để xem lại</small>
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

        <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-[10px] text-xs text-slate-700">
          <label className="flex items-center justify-between gap-2">
            <span>Trọng số Semantic:</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={weights.semantic}
              onChange={(e) => setWeights({ ...weights, semantic: Number(e.target.value) })}
              className="w-20 border border-slate-300 rounded px-2 py-1 bg-white"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span>Trọng số Skill:</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={weights.skill}
              onChange={(e) => setWeights({ ...weights, skill: Number(e.target.value) })}
              className="w-20 border border-slate-300 rounded px-2 py-1 bg-white"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span>Trọng số TF-IDF:</span>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={weights.tfidf}
              onChange={(e) => setWeights({ ...weights, tfidf: Number(e.target.value) })}
              className="w-20 border border-slate-300 rounded px-2 py-1 bg-white"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-700">
          <label className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-[10px]">
            <span className="font-medium">Model chấm điểm:</span>
            <select
              value={embeddingModel}
              onChange={(e) => setEmbeddingModel(e.target.value)}
              className="border border-slate-300 rounded px-2 py-1 bg-white text-xs"
            >
              <option value="paraphrase-multilingual-MiniLM-L12-v2">MiniLM-L12 (Nhanh)</option>
              <option value="intfloat/multilingual-e5-small">Multilingual-E5 (Cân bằng)</option>
              <option value="BAAI/bge-m3">BGE-M3 (Chính xác cao)</option>
              <option value="tfidf-only">TF-IDF Thuần (Siêu nhanh)</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-[10px]">
            <span className="font-medium">Model giải thích:</span>
            <select
              value={explainerMode}
              onChange={(e) => setExplainerMode(e.target.value)}
              className="border border-slate-300 rounded px-2 py-1 bg-white text-xs"
            >
              <option value="rule">Rule-based (0đ)</option>
              <option value="ollama">Ollama Local</option>
              <option value="cloud">Cloud LLM (API Key)</option>
            </select>
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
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
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Kết quả xếp hạng: {report.job_title} (#{report.session_id})
            </h2>
            <button
              type="button"
              onClick={() => exportCsv(report.job_title, filteredResults)}
              className="px-3.5 py-2 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              Xuất CSV ({filteredResults.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên file CV hoặc ngành..."
              className="flex-1 min-w-[200px] border border-slate-300 rounded-[10px] px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
            />
            <div className="flex gap-1.5">
              {[
                { id: "all", label: "Tất cả" },
                { id: "passed", label: "Đạt" },
                { id: "rejected", label: "Loại" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterStatus(f.id)}
                  className={`px-3 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer ${
                    filterStatus === f.id
                      ? "bg-[#2563eb] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                  <th className="p-3">#</th>
                  <th className="p-3">File CV</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Tổng điểm</th>
                  <th className="p-3">Semantic / Skill / TF-IDF</th>
                  <th className="p-3">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((r, i) => (
                  <tr
                    key={r.resume_id}
                    onClick={() => setSelected(r)}
                    className="border-b border-slate-100 hover:bg-blue-50/50 cursor-pointer"
                  >
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3 font-medium text-slate-900">
                      {r.filename}
                      <span className="block text-xs text-slate-500 font-normal">
                        {r.detected_industry} · {r.years_of_exp} năm KN
                      </span>
                    </td>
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
                    <td className="p-3 text-xs text-[#2563eb] font-medium">Xem chi tiết →</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-lg font-bold text-slate-900">
              Phiên sàng lọc gần nhất
            </h2>
            <button
              type="button"
              onClick={() => onOpenHistory?.(null)}
              className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
            >
              Xem tất cả lịch sử →
            </button>
          </div>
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
                {history.slice(0, 5).map((h) => (
                  <tr
                    key={h.session_id}
                    onClick={() => (onOpenHistory ? onOpenHistory(h.session_id) : handleOpenSession(h.session_id))}
                    className="border-b border-slate-100 hover:bg-blue-50/50 cursor-pointer"
                  >
                    <td className="p-3 font-semibold text-[#1d4ed8]">#{h.session_id}</td>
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

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-[18px] p-6 shadow-2xl max-h-[85vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.filename}</h3>
                <p className="text-xs text-slate-500">
                  Ngành: {selected.detected_industry} · Kinh nghiệm: {selected.years_of_exp} năm · Tổng điểm:{" "}
                  <b className="text-[#1d4ed8]">{selected.scores.final_score}%</b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium cursor-pointer"
              >
                Đóng
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 text-sm text-slate-700">
              <b>Đánh giá:</b> {selected.explanation?.summary || selected.reject_reason}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-slate-800 mb-1.5">Kỹ năng đã khớp</p>
                <div className="flex flex-wrap gap-1.5">
                  {(selected.matched_skills || []).length === 0 ? (
                    <span className="text-xs text-slate-500">Không có</span>
                  ) : (
                    selected.matched_skills.map((s) => (
                      <span key={s} className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs">
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <p className="font-semibold text-slate-800 mb-1.5">Kỹ năng còn thiếu</p>
                <div className="flex flex-wrap gap-1.5">
                  {(selected.missing_skills || []).length === 0 ? (
                    <span className="text-xs text-slate-500">Không có</span>
                  ) : (
                    selected.missing_skills.map((s) => (
                      <span key={s} className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded-full text-xs">
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {selected.explanation?.interview_questions?.length > 0 && (
              <div>
                <p className="font-semibold text-sm text-slate-800 mb-1.5">Câu hỏi phỏng vấn gợi ý</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  {selected.explanation.interview_questions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
