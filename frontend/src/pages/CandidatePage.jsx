import { useRef, useState } from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { analyzeCandidate } from "../api/client";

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

export default function CandidatePage() {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [jdText, setJdText] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [minYears, setMinYears] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  function pickFile(f) {
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt"].includes(ext || "")) {
      setError("Chỉ hỗ trợ định dạng .pdf, .docx hoặc .txt.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("Dung lượng tệp tối đa 5 MB.");
      return;
    }
    setError("");
    setFile(f);
  }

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
      fd.append("min_years_exp", String(minYears || 0));
      setResult(await analyzeCandidate(fd));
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
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-5"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900">Điều chỉnh CV để tăng cơ hội phỏng vấn</h2>
          <p className="text-xs text-slate-500 mt-1">
            Tải CV và dán mô tả công việc để chấm điểm ATS, tìm kỹ năng thiếu và nhận gợi ý sửa.
          </p>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className="w-5 h-5 rounded-full bg-blue-100 text-[#1d4ed8] text-xs font-bold flex items-center justify-center">
              1
            </span>
            Tải lên CV
          </label>

          {file ? (
            <div className="flex items-center gap-3 p-3 rounded-xl border border-blue-200 bg-blue-50/50">
              <div className="w-10 h-10 rounded-lg bg-[#2563eb] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {file.name.split(".").pop()?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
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
              className={`border-2 border-dashed rounded-xl p-5 text-center transition cursor-pointer ${
                dragOver
                  ? "border-[#2563eb] bg-blue-50"
                  : "border-slate-300 hover:border-[#2563eb] hover:bg-slate-50"
              }`}
            >
              <svg
                className="w-7 h-7 mx-auto text-[#2563eb] mb-2"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <p className="text-sm font-semibold text-slate-800">Tải CV lên hoặc kéo thả vào đây</p>
              <p className="text-xs text-slate-500 mt-1">Hỗ trợ .pdf, .docx, .txt · Tối đa 5 MB</p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            hidden
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="jd-text" className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className="w-5 h-5 rounded-full bg-blue-100 text-[#1d4ed8] text-xs font-bold flex items-center justify-center">
              2
            </span>
            Thêm mô tả công việc (JD)
          </label>
          <textarea
            id="jd-text"
            rows={5}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            className="w-full border border-slate-300 rounded-[10px] p-3 text-sm focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
            placeholder="Dán nội dung mô tả công việc vào đây..."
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

        <button
          disabled={loading || !file || !jdText.trim()}
          className="w-full py-2.5 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Đang phân tích CV..." : "Bắt đầu quét CV"}
        </button>
      </form>

      <div className="lg:col-span-7 bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Báo cáo phân tích CV</h2>

        {!result ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-600">
              Tải CV và nhập JD ở cột bên trái để xem báo cáo chấm điểm ATS chi tiết.
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border border-slate-200">
                <p className="text-xs font-bold text-[#1d4ed8] mb-1">01 · Match Score</p>
                <p className="text-xs text-slate-500">Chấm điểm tổng hợp ngữ nghĩa, kỹ năng và từ khóa.</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200">
                <p className="text-xs font-bold text-[#1d4ed8] mb-1">02 · Skill Gap</p>
                <p className="text-xs text-slate-500">Chỉ rõ kỹ năng đã khớp và kỹ năng còn thiếu so với JD.</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200">
                <p className="text-xs font-bold text-[#1d4ed8] mb-1">03 · Gợi ý sửa CV</p>
                <p className="text-xs text-slate-500">Đề xuất chỉnh sửa cụ thể để tăng tỷ lệ qua vòng lọc.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-sm">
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
            </div>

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
  );
}
