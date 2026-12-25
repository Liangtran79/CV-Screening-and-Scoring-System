import { useEffect, useMemo, useState } from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import {
  deleteCandidateHistory,
  deleteHrSession,
  fetchCandidateHistory,
  fetchHrHistory,
  fetchHrSession,
  updateCandidateHistory,
  updateHrSession,
} from "../api/client";

function CrudIcons({ onView, onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        title="Xem chi tiết"
        aria-label="Xem chi tiết"
        onClick={onView}
        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
      <button
        type="button"
        title="Sửa"
        aria-label="Sửa"
        onClick={onEdit}
        className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      </button>
      <button
        type="button"
        title="Xóa"
        aria-label="Xóa"
        onClick={onDelete}
        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </button>
    </div>
  );
}

function DetailScoreCircle({ score }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Math.round(score || 0)));
  const color = clamped >= 75 ? "#16a34a" : clamped >= 50 ? "#f59e0b" : "#dc2626";
  const label = clamped >= 75 ? "Phù hợp cao" : clamped >= 50 ? "Cần cân nhắc" : "Chưa phù hợp";

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="9" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - clamped / 100)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-slate-900 leading-none">{clamped}</span>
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

function scoreColor(val) {
  if (val >= 75) return "#16a34a";
  if (val >= 50) return "#f59e0b";
  return "#dc2626";
}

export default function HistoryPage({ initialSelection, onClearSelection, onNavigate }) {
  const [tab, setTab] = useState(initialSelection?.type || "candidate"); // "candidate" | "hr"
  const [candidateList, setCandidateList] = useState([]);
  const [hrList, setHrList] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | passed | rejected
  const [loading, setLoading] = useState(true);

  const [detailCandidate, setDetailCandidate] = useState(null);
  const [detailHr, setDetailHr] = useState(null);
  const [expandedResumeId, setExpandedResumeId] = useState(null);
  const [copied, setCopied] = useState(false);

  // State sửa inline CRUD
  const [editingCandidate, setEditingCandidate] = useState(null); // { id, filename, detected_industry }
  const [editingHr, setEditingHr] = useState(null); // { session_id, job_title }

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchCandidateHistory().catch(() => []),
      fetchHrHistory().catch(() => []),
    ])
      .then(([cand, hr]) => {
        setCandidateList(cand);
        setHrList(hr);
        if (initialSelection?.type === "candidate" && initialSelection.item) {
          setTab("candidate");
          setDetailCandidate(initialSelection.item);
          setDetailHr(null);
          onClearSelection?.();
        } else if (initialSelection?.type === "hr" && initialSelection.sessionId) {
          setTab("hr");
          setDetailCandidate(null);
          fetchHrSession(initialSelection.sessionId).then(setDetailHr).catch(() => {});
          onClearSelection?.();
        }
      })
      .finally(() => setLoading(false));
  }, [initialSelection, onClearSelection]);

  const filteredCandidate = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidateList
      .filter((c) =>
        statusFilter === "all" ? true : statusFilter === "passed" ? c.passed_rules : !c.passed_rules
      )
      .filter(
        (c) =>
          !q ||
          c.filename.toLowerCase().includes(q) ||
          (c.detected_industry || "").toLowerCase().includes(q) ||
          (c.jd_preview || "").toLowerCase().includes(q)
      );
  }, [candidateList, search, statusFilter]);

  const filteredHr = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return hrList;
    return hrList.filter((h) => h.job_title.toLowerCase().includes(q));
  }, [hrList, search]);

  async function openHrSession(sessionId) {
    try {
      const data = await fetchHrSession(sessionId);
      setDetailHr(data);
      setExpandedResumeId(data.results?.[0]?.resume_id ?? null);
    } catch {
      /* bỏ qua nếu không tải được */
    }
  }

  async function saveEditCandidate(e) {
    e.preventDefault();
    if (!editingCandidate) return;
    const updated = await updateCandidateHistory(editingCandidate.id, {
      filename: editingCandidate.filename,
      detected_industry: editingCandidate.detected_industry,
    });
    setCandidateList((prev) =>
      prev.map((c) => (c.id === editingCandidate.id ? { ...c, ...updated } : c))
    );
    setEditingCandidate(null);
  }

  async function removeCandidate(id) {
    if (!window.confirm("Xóa bản ghi lịch sử quét CV này?")) return;
    await deleteCandidateHistory(id);
    setCandidateList((prev) => prev.filter((c) => c.id !== id));
  }

  async function saveEditHr(e) {
    e.preventDefault();
    if (!editingHr) return;
    const updated = await updateHrSession(editingHr.session_id, { job_title: editingHr.job_title });
    setHrList((prev) =>
      prev.map((h) => (h.session_id === editingHr.session_id ? { ...h, ...updated } : h))
    );
    setEditingHr(null);
  }

  async function removeHr(sessionId) {
    if (!window.confirm("Xóa đợt lọc HR này khỏi lịch sử?")) return;
    await deleteHrSession(sessionId);
    setHrList((prev) => prev.filter((h) => h.session_id !== sessionId));
  }

  function copyCandidateSummary(c) {
    const text = [
      `Báo cáo CV: ${c.filename} (${c.detected_industry})`,
      `Điểm ATS: ${c.scores?.final_score ?? 0}% · Trạng thái: ${c.passed_rules ? "Đạt" : c.reject_reason}`,
      `Kỹ năng khớp: ${(c.matched_skills || []).join(", ") || "Không có"}`,
      `Kỹ năng thiếu: ${(c.missing_skills || []).join(", ") || "Không đáng kể"}`,
      `Đề xuất: ${(c.tips || []).join(" | ")}`,
    ].join("\n");
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  // ---- CHI TIẾT QUÉT CV (TRONG TRANG) ----
  if (detailCandidate) {
    const s = detailCandidate.scores || {};
    const radarData = [
      { metric: "Ngữ nghĩa", score: Math.round(s.semantic_score || 0) },
      { metric: "Kỹ năng", score: Math.round(s.rule_score || 0) },
      { metric: "Từ khóa", score: Math.round(s.tfidf_score || 0) },
    ];

    return (
      <div className="space-y-5">
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDetailCandidate(null)}
              title="Quay lại danh sách"
              aria-label="Quay lại danh sách"
              className="w-9 h-9 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shrink-0 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div>
              <p className="text-[11px] font-medium text-slate-400">
                Lịch sử tra cứu / Quét CV / {detailCandidate.filename}
              </p>
              <h2 className="text-base font-bold text-slate-900">{detailCandidate.filename}</h2>
              <p className="text-xs text-slate-500">
                Ngành: <b>{detailCandidate.detected_industry}</b> · Kinh nghiệm:{" "}
                <b>{detailCandidate.years_of_exp} năm</b> ·{" "}
                {new Date(detailCandidate.created_at).toLocaleString("vi-VN")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyCandidateSummary(detailCandidate)}
              className="px-3 py-1.5 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
            >
              {copied ? "✓ Đã sao chép" : "Sao chép tóm tắt"}
            </button>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                detailCandidate.passed_rules ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {detailCandidate.passed_rules ? "Đạt điều kiện cứng" : detailCandidate.reject_reason || "Loại"}
            </span>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-5">
            <DetailScoreCircle score={s.final_score} />

            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                  <Radar dataKey="score" stroke="#2563eb" fill="#2563eb" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {[
                { label: "Ngữ nghĩa (BERT)", val: s.semantic_score ?? 0 },
                { label: "Độ phủ kỹ năng", val: s.rule_score ?? 0 },
                { label: "Từ khóa (TF-IDF)", val: s.tfidf_score ?? 0 },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">{m.label}</span>
                    <b className="text-slate-900">{m.val}%</b>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${Math.min(100, m.val)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mô tả công việc đã đối chiếu</h3>
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                {detailCandidate.jd_preview || "Không có trích đoạn JD"}
              </p>
            </div>

            <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold text-slate-800 uppercase mb-2">
                  Kỹ năng đã khớp ({(detailCandidate.matched_skills || []).length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(detailCandidate.matched_skills || []).length === 0 ? (
                    <span className="text-xs text-slate-400">Không có</span>
                  ) : (
                    detailCandidate.matched_skills.map((sk) => (
                      <span key={sk} className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs">
                        ✓ {sk}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 uppercase mb-2">
                  Còn thiếu – Skill Gap ({(detailCandidate.missing_skills || []).length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(detailCandidate.missing_skills || []).length === 0 ? (
                    <span className="text-xs text-emerald-700">Đủ kỹ năng yêu cầu</span>
                  ) : (
                    detailCandidate.missing_skills.map((sk) => (
                      <span key={sk} className="px-2.5 py-1 bg-rose-100 text-rose-800 rounded-full text-xs">
                        ! {sk}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {detailCandidate.tips?.length > 0 && (
              <div className="bg-amber-50/70 border border-amber-200/80 p-6 rounded-[18px]">
                <h3 className="text-sm font-bold text-slate-900 mb-2">Đề xuất cải thiện CV</h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
                  {detailCandidate.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---- CHI TIẾT ĐỢT LỌC HR (TRONG TRANG) ----
  if (detailHr) {
    return (
      <div className="space-y-5">
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDetailHr(null)}
              title="Quay lại danh sách"
              aria-label="Quay lại danh sách"
              className="w-9 h-9 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shrink-0 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div>
              <p className="text-[11px] font-medium text-slate-400">
                Lịch sử tra cứu / Đợt lọc HR / #{detailHr.session_id}
              </p>
              <h2 className="text-base font-bold text-slate-900">
                Đợt lọc #{detailHr.session_id}: {detailHr.job_title}
              </h2>
              <p className="text-xs text-slate-500">
                Đạt điều kiện: <b>{detailHr.passed_count} / {detailHr.total_cvs}</b> CV
              </p>
            </div>
          </div>
          {detailHr.required_skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {detailHr.required_skills.map((sk) => (
                <span key={sk} className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-medium">
                  {sk}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Danh sách xếp hạng ứng viên</h3>
          {(detailHr.results || []).map((r, i) => {
            const isOpen = expandedResumeId === r.resume_id;
            return (
              <div key={r.resume_id} className="border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedResumeId(isOpen ? null : r.resume_id)}
                  className="w-full p-4 bg-slate-50/70 hover:bg-blue-50/40 flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#2563eb] text-white text-xs font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{r.filename}</p>
                      <p className="text-xs text-slate-500">
                        {r.detected_industry} · {r.years_of_exp} năm KN
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        r.passed_rules ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {r.passed_rules ? "Đạt" : "Loại"}
                    </span>
                    <span className="text-base font-bold text-[#1d4ed8]">{r.scores?.final_score ?? 0}%</span>
                    <span className="text-xs text-slate-400">{isOpen ? "▲" : "▼"}</span>
                  </div>
                </button>

                {isOpen && (
                  <div className="p-4 bg-white border-t border-slate-200 space-y-3 text-sm">
                    <p className="text-xs text-slate-600">
                      <b>Đánh giá:</b> {r.explanation?.summary || r.reject_reason}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-slate-700">Kỹ năng khớp: </span>
                        {(r.matched_skills || []).join(", ") || "Không có"}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700">Còn thiếu: </span>
                        {(r.missing_skills || []).join(", ") || "Không đáng kể"}
                      </div>
                    </div>
                    {r.explanation?.interview_questions?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-800 mb-1">Câu hỏi phỏng vấn gợi ý:</p>
                        <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                          {r.explanation.interview_questions.map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---- DANH SÁCH LỊCH SỬ ----
  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("candidate")}
            className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer ${
              tab === "candidate" ? "bg-[#2563eb] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Lịch sử Quét CV ({candidateList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("hr")}
            className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer ${
              tab === "hr" ? "bg-[#2563eb] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Lịch sử Đợt lọc HR ({hrList.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {tab === "candidate" && (
            <div className="flex gap-1 bg-slate-100 p-1 rounded-[10px]">
              {[
                { id: "all", label: "Tất cả" },
                { id: "passed", label: "Đạt" },
                { id: "rejected", label: "Loại" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                    statusFilter === f.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên file, ngành, vị trí..."
            className="flex-1 sm:w-56 border border-slate-300 rounded-[10px] px-3 py-2 text-sm focus:outline-none focus:border-[#2563eb]"
          />

          <button
            type="button"
            onClick={() => onNavigate?.(tab === "candidate" ? "candidate" : "hr")}
            className="px-3.5 py-2 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>{tab === "candidate" ? "Quét CV mới" : "Tạo đợt lọc"}</span>
          </button>
        </div>
      </div>

      {editingCandidate && (
        <form
          onSubmit={saveEditCandidate}
          className="bg-white p-4 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex flex-wrap items-end gap-3 border border-blue-200"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên file CV</label>
            <input
              value={editingCandidate.filename}
              onChange={(e) => setEditingCandidate({ ...editingCandidate, filename: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
              required
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ngành</label>
            <input
              value={editingCandidate.detected_industry}
              onChange={(e) => setEditingCandidate({ ...editingCandidate, detected_industry: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
              required
            />
          </div>
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#2563eb] text-white text-xs font-semibold cursor-pointer">
            Lưu thay đổi
          </button>
          <button type="button" onClick={() => setEditingCandidate(null)} className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs cursor-pointer">
            Hủy
          </button>
        </form>
      )}

      {editingHr && (
        <form
          onSubmit={saveEditHr}
          className="bg-white p-4 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex flex-wrap items-end gap-3 border border-blue-200"
        >
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên vị trí đợt lọc #{editingHr.session_id}</label>
            <input
              value={editingHr.job_title}
              onChange={(e) => setEditingHr({ ...editingHr, job_title: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
              required
            />
          </div>
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#2563eb] text-white text-xs font-semibold cursor-pointer">
            Lưu thay đổi
          </button>
          <button type="button" onClick={() => setEditingHr(null)} className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs cursor-pointer">
            Hủy
          </button>
        </form>
      )}

      {loading ? (
        <div className="bg-white p-8 rounded-[18px] text-sm text-slate-500">Đang tải lịch sử tra cứu...</div>
      ) : tab === "candidate" ? (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          {filteredCandidate.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">Không tìm thấy lịch sử phù hợp</p>
              <p className="text-xs text-slate-500">Hãy thử đổi từ khóa tìm kiếm hoặc bỏ bộ lọc trạng thái.</p>
              {(search || statusFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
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
                    <th className="p-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidate.map((c) => {
                    const score = c.scores?.final_score ?? 0;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setDetailCandidate(c)}
                        className="border-b border-slate-100 hover:bg-blue-50/50 transition cursor-pointer"
                      >
                        <td className="p-3 font-medium text-slate-900">{c.filename}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                            {c.detected_industry}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-slate-500 max-w-[220px] truncate">{c.jd_preview}</td>
                        <td className="p-3">
                          <div className="w-24">
                            <span className="font-bold text-xs text-slate-900">{score}%</span>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.max(0, score))}%`,
                                  backgroundColor: scoreColor(score),
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              c.passed_rules ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {c.passed_rules ? "Đạt" : "Loại"}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-slate-500">
                          {new Date(c.created_at).toLocaleString("vi-VN")}
                        </td>
                        <td className="p-3">
                          <CrudIcons
                            onView={() => setDetailCandidate(c)}
                            onEdit={() =>
                              setEditingCandidate({
                                id: c.id,
                                filename: c.filename,
                                detected_industry: c.detected_industry,
                              })
                            }
                            onDelete={() => removeCandidate(c.id)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          {filteredHr.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-700">Chưa có đợt lọc HR nào</p>
              <p className="text-xs text-slate-500 mt-1">Hãy tạo một đợt sàng lọc lô CV ở mục Lọc & Xếp hạng CV.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                    <th className="p-3">ID</th>
                    <th className="p-3">Vị trí tuyển dụng</th>
                    <th className="p-3">Đạt / Tổng CV</th>
                    <th className="p-3">Thời gian</th>
                    <th className="p-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHr.map((h) => (
                    <tr
                      key={h.session_id}
                      onClick={() => openHrSession(h.session_id)}
                      className="border-b border-slate-100 hover:bg-blue-50/50 transition cursor-pointer"
                    >
                      <td className="p-3 font-semibold text-[#1d4ed8]">#{h.session_id}</td>
                      <td className="p-3 font-medium text-slate-900">{h.job_title}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700 font-medium">
                          {h.passed_count} / {h.total_cvs}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-slate-500">
                        {new Date(h.created_at).toLocaleString("vi-VN")}
                      </td>
                      <td className="p-3">
                        <CrudIcons
                          onView={() => openHrSession(h.session_id)}
                          onEdit={() => setEditingHr({ session_id: h.session_id, job_title: h.job_title })}
                          onDelete={() => removeHr(h.session_id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
