import { useEffect, useRef, useState } from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { analyzeCandidate, fetchCandidateHistory } from "../api/client";
import kcvReportPreview from "../assets/kcv-report-preview.jpg";

const formatBytes = (b) =>
  b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

function ScoreCircle({ score }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const color = clamped >= 75 ? "#16a34a" : clamped >= 50 ? "#f59e0b" : "#dc2626";
  const label = clamped >= 75 ? "Phù hợp cao" : clamped >= 50 ? "Cần cân nhắc" : "Chưa phù hợp";

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
          <circle cx="56" cy="56" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - clamped / 100)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900 leading-none">{clamped}</span>
          <span className="text-[11px] text-slate-500 mt-0.5">/ 100</span>
        </div>
      </div>
      <div>
        <span
          className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mb-1"
          style={{
            backgroundColor: clamped >= 75 ? "#dcfce7" : clamped >= 50 ? "#fef3c7" : "#fee2e2",
            color,
          }}
        >
          {label}
        </span>
        <p className="text-sm font-semibold text-slate-900">Điểm tương thích ATS</p>
        <p className="text-xs text-slate-500">Tổng hợp Semantic, Skill & TF-IDF</p>
      </div>
    </div>
  );
}

export default function CandidateCheckPage({ onOpenHistory }) {
  const fileInputRef = useRef(null);
  const [cvMode, setCvMode] = useState("file"); // "file" | "text"
  const [file, setFile] = useState(null);
  const [cvText, setCvText] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [jdText, setJdText] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [minYears, setMinYears] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCandidateHistory().then(setHistory).catch(() => {});
  }, []);

  useEffect(() => {
    if (!file || !/\.(png|jpe?g|webp|bmp)$/i.test(file.name)) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pickFile(f) {
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt", "png", "jpg", "jpeg", "webp"].includes(ext || "")) {
      setError("Chỉ hỗ trợ định dạng .pdf, .docx, .txt hoặc ảnh (.png, .jpg, .webp).");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("Dung lượng tệp tối đa 5 MB.");
      return;
    }
    setError("");
    setFile(f);
  }

  const hasCv = cvMode === "file" ? Boolean(file) : Boolean(cvText.trim());

  async function handleSubmit(e) {
    e.preventDefault();
    if (!hasCv || !jdText.trim()) return;
    setLoading(true);
    setError("");
    try {
      const uploadFile =
        cvMode === "file"
          ? file
          : new File([cvText.trim()], "cv-dan-van-ban.txt", { type: "text/plain" });
      const fd = new FormData();
      fd.append("cv_file", uploadFile);
      fd.append("jd_text", jdText);
      fd.append("required_skills", requiredSkills);
      fd.append("min_years_exp", String(minYears || 0));
      setResult(await analyzeCandidate(fd));
      fetchCandidateHistory().then(setHistory).catch(() => {});
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }

  const radarData = result
    ? [
        { metric: "Ngữ nghĩa", score: Math.round(result.scores.semantic_score) },
        { metric: "Kỹ năng", score: Math.round(result.scores.rule_score) },
        { metric: "Từ khóa", score: Math.round(result.scores.tfidf_score) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[20px] p-6 sm:p-8 shadow-[0_8px_30px_rgba(15,23,42,0.06)] grid lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-6">
          <div>
            <h2 className="text-2xl sm:text-[1.75rem] font-extrabold text-slate-900 leading-tight">
              Điều chỉnh CV để tăng cơ hội phỏng vấn
            </h2>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              Tăng cơ hội phỏng vấn nhờ đề xuất cải thiện CV, chấm điểm theo ATS và tối ưu kỹ năng — tùy chỉnh theo từng vị trí.
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <span className="w-5 h-5 rounded-full border border-slate-400 text-slate-700 text-xs font-bold flex items-center justify-center">
                1
              </span>
              Tải lên CV<span className="text-rose-500">*</span>
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCvMode("file")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  cvMode === "file"
                    ? "border-[#2563eb] text-[#2563eb] bg-blue-50/70"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                Tải lên tệp
              </button>
              <button
                type="button"
                onClick={() => setCvMode("text")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  cvMode === "text"
                    ? "border-[#2563eb] text-[#2563eb] bg-blue-50/70"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                Dán văn bản
              </button>
            </div>

            {cvMode === "file" ? (
              file ? (
                <div className="flex items-center gap-3 p-3 rounded-xl border border-blue-200 bg-blue-50/50">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={file.name}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[#2563eb] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {file.name.split(".").pop()?.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatBytes(file.size)}
                      {previewUrl && " · Ảnh CV (Vision AI)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label="Gỡ tệp"
                    className="w-7 h-7 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`border border-dashed rounded-xl py-6 px-4 text-center transition cursor-pointer ${
                    dragOver
                      ? "border-[#2563eb] bg-blue-50"
                      : "border-slate-300 bg-slate-50/70 hover:border-[#2563eb] hover:bg-blue-50/30"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#2563eb]">Tải tệp CV lên</p>
                  <p className="text-xs text-slate-500 mt-1">Kéo thả tệp vào đây hoặc bấm để chọn tệp.</p>
                </div>
              )
            ) : (
              <textarea
                rows={5}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                className="w-full border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
                placeholder="Dán toàn bộ nội dung CV của bạn vào đây..."
              />
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              ⓘ Định dạng được hỗ trợ: .pdf, .docx, .txt, .png, .jpg, .webp. Dung lượng tối đa: 5 MB.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
              hidden
              onChange={(e) => {
                pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <div className="space-y-3">
            <label htmlFor="jd-text" className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <span className="w-5 h-5 rounded-full border border-slate-400 text-slate-700 text-xs font-bold flex items-center justify-center">
                2
              </span>
              Thêm mô tả công việc<span className="text-rose-500">*</span>
            </label>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#2563eb] text-[#2563eb] bg-blue-50/70">
                Dán văn bản
              </span>
            </div>

            <textarea
              id="jd-text"
              rows={4}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              className="w-full border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
              placeholder="Mô tả công việc càng chi tiết thì KCV AI có thể check CV của bạn tốt hơn."
              required
            />
            {jdText.trim().length > 0 && jdText.trim().length < 80 && (
              <p className="text-xs text-amber-700">
                Gợi ý: Nên dán JD chi tiết hơn (tối thiểu ~80 ký tự) để AI chấm chính xác hơn.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kỹ năng bắt buộc (tùy chọn)
              </label>
              <input
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm focus:outline-none focus:border-[#2563eb]"
                placeholder="Python, Django, SQL"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kinh nghiệm tối thiểu (năm)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={minYears}
                onChange={(e) => setMinYears(e.target.value)}
                className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm focus:outline-none focus:border-[#2563eb]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <button
              disabled={loading || !hasCv || !jdText.trim()}
              className="px-6 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold transition disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
            >
              {loading ? "Đang phân tích CV..." : "Bắt đầu quét"}
            </button>
          </div>
        </form>

        <div className="lg:col-span-6">
          {!result ? (
            <div className="relative">
              <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.08)] bg-white">
                <img
                  src={kcvReportPreview}
                  alt="Mẫu báo cáo phân tích CV KCV"
                  className="w-full h-auto object-contain block"
                />
              </div>
              <p className="text-xs text-slate-500 text-center mt-3">
                Ảnh minh họa báo cáo KCV · Tải CV và dán JD bên trái để xem kết quả phân tích thực tế
              </p>
            </div>
          ) : (
            <div className="space-y-5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">Báo cáo phân tích CV</h2>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Quét CV mới
                </button>
              </div>
            {result.warning && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs">
                {result.warning}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 items-center p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <ScoreCircle score={result.scores.final_score} />
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                    <Radar dataKey="score" stroke="#2563eb" fill="#2563eb" fillOpacity={0.25} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {[
                { label: "Ngữ nghĩa (BERT)", val: result.scores.semantic_score },
                { label: "Độ phủ kỹ năng", val: result.scores.rule_score },
                { label: "Từ khóa (TF-IDF)", val: result.scores.tfidf_score },
              ].map((m) => (
                <div key={m.label} className="p-3 rounded-xl border border-slate-200">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600">{m.label}</span>
                    <b className="text-slate-900">{m.val}%</b>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563eb] rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, m.val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-slate-600">
              <span className="px-2.5 py-1 rounded-full bg-slate-100">
                Ngành dự đoán: <b className="text-slate-900">{result.detected_industry}</b>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100">
                Kinh nghiệm tách được: <b className="text-slate-900">{result.years_of_exp} năm</b>
              </span>
              <span
                className={`px-2.5 py-1 rounded-full font-medium ${
                  result.passed_rules ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                }`}
              >
                {result.passed_rules ? "Đạt điều kiện cứng" : result.reject_reason}
              </span>
              {(result.source_type === "image" || result.source_type === "pdf_scan") && (
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                  Nguồn: {result.source_type === "image" ? "Ảnh CV (Vision AI)" : "PDF Scan (Vision AI)"}
                </span>
              )}
            </div>

            {result.ocr_preview && (result.source_type === "image" || result.source_type === "pdf_scan") && (
              <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <summary className="cursor-pointer font-semibold text-slate-800">
                  Nội dung Vision AI trích xuất từ ảnh CV
                </summary>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-slate-600 max-h-48 overflow-y-auto">
                  {result.ocr_preview}
                </pre>
              </details>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200">
                <p className="font-semibold text-slate-800 mb-2 text-xs uppercase tracking-wide">
                  Kỹ năng đã khớp ({result.matched_skills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.matched_skills.length === 0 ? (
                    <span className="text-xs text-slate-400">Chưa khớp kỹ năng bắt buộc nào</span>
                  ) : (
                    result.matched_skills.map((s) => (
                      <span key={s} className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs">
                        ✓ {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200">
                <p className="font-semibold text-slate-800 mb-2 text-xs uppercase tracking-wide">
                  Còn thiếu – Skill Gap ({result.missing_skills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.missing_skills.length === 0 ? (
                    <span className="text-xs text-emerald-700">Đủ kỹ năng yêu cầu</span>
                  ) : (
                    result.missing_skills.map((s) => (
                      <span key={s} className="px-2.5 py-1 bg-rose-100 text-rose-800 rounded-full text-xs">
                        ! {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80">
              <p className="font-semibold text-slate-900 mb-2">Đề xuất cải thiện CV</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
                {result.tips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
      </div>

      {history.length > 0 && (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-slate-900">
              Lịch sử kiểm tra CV gần nhất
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
                  <th className="p-3">File CV</th>
                  <th className="p-3">Ngành</th>
                  <th className="p-3">JD đối chiếu</th>
                  <th className="p-3">Điểm ATS</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 5).map((h) => (
                  <tr
                    key={h.id}
                    onClick={() => (onOpenHistory ? onOpenHistory(h) : setResult(h))}
                    className="border-b border-slate-100 hover:bg-blue-50/50 cursor-pointer"
                  >
                    <td className="p-3 font-medium text-slate-900">{h.filename}</td>
                    <td className="p-3 text-xs text-slate-600">{h.detected_industry}</td>
                    <td className="p-3 text-xs text-slate-500 max-w-[220px] truncate">{h.jd_preview}</td>
                    <td className="p-3 font-bold text-[#1d4ed8]">{h.scores?.final_score ?? 0}%</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          h.passed_rules ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {h.passed_rules ? "Đạt" : "Loại"}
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
