import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchAiStatus, retrainAiFromDb } from "../api/client";

export default function AiModelsPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selectedEmbedding, setSelectedEmbedding] = useState(
    () => localStorage.getItem("ai_embedding_model") || "paraphrase-multilingual-MiniLM-L12-v2"
  );
  const [selectedExplainer, setSelectedExplainer] = useState(
    () => localStorage.getItem("ai_explainer_mode") || "rule"
  );

  async function load() {
    setLoading(true);
    setError("");
    try {
      setStatus(await fetchAiStatus());
    } catch (err) {
      setError(err?.response?.data?.detail || "Không tải được thông tin mô hình AI.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRetrain() {
    setRetraining(true);
    setMessage("");
    setError("");
    try {
      const res = await retrainAiFromDb();
      if (!res.ok) {
        setError(res.detail || "Chưa thể retrain.");
      } else {
        setMessage(
          `Đã train lại thành công với ${res.added_rows} CV đã duyệt từ DB! Model tốt nhất: ${res.summary.best_model} (Macro-F1: ${(res.summary.best_macro_f1 * 100).toFixed(1)}%).`
        );
        await load();
      }
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    } finally {
      setRetraining(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white p-8 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] text-sm text-slate-500">
        Đang tải thông tin cấu hình và mô hình AI...
      </div>
    );
  }

  const metrics = status?.classifier_metrics || {};
  const comparison = metrics.comparison || [];
  const industries = metrics.industries || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-xs font-semibold text-slate-500 uppercase mb-2">Model phân loại ngành</span>
          <strong className="text-xl font-bold text-[#1d4ed8]">
            {status?.classifier_ready ? metrics.best_model || "Đã sẵn sàng" : "Chưa train"}
          </strong>
          <small className="block text-xs text-slate-500 mt-1.5">
            Macro-F1: {metrics.best_macro_f1 ? `${(metrics.best_macro_f1 * 100).toFixed(1)}%` : "—"}
          </small>
        </div>

        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-xs font-semibold text-slate-500 uppercase mb-2">Mẫu dữ liệu đã train</span>
          <strong className="text-2xl font-bold text-[#1d4ed8]">{metrics.dataset_rows ?? 0}</strong>
          <small className="block text-xs text-slate-500 mt-1.5">
            Phủ {industries.length} nhóm ngành nghề
          </small>
        </div>

        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-xs font-semibold text-slate-500 uppercase mb-2">CV lưu trong DB</span>
          <strong className="text-2xl font-bold text-[#1d4ed8]">{status?.db_stats?.total_resumes ?? 0}</strong>
          <small className="block text-xs text-slate-500 mt-1.5">
            {status?.db_stats?.verified_resumes ?? 0} đã duyệt · {status?.db_stats?.image_resumes ?? 0} CV ảnh
          </small>
        </div>

        <div className="bg-white p-5 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <span className="block text-xs font-semibold text-slate-500 uppercase mb-2">GPU Vision Worker</span>
          <strong className={`text-base font-bold ${status?.gpu_worker?.online ? "text-emerald-600" : "text-slate-700"}`}>
            {status?.gpu_worker?.online
              ? `Online (${status.gpu_worker.gpu?.device || "GPU"})`
              : status?.gpu_worker?.configured
              ? "Offline"
              : "Chưa cấu hình"}
          </strong>
          <small className="block text-xs text-slate-500 mt-1.5 truncate">
            {status?.gpu_worker?.online
              ? `Engine: ${status.gpu_worker.model || status.gpu_worker.engine}`
              : status?.gpu_worker?.url || "Đặt AI_GPU_WORKER_URL trong .env"}
          </small>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Kiến trúc AI đang vận hành</h2>
          <div className="space-y-3 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-[#1d4ed8] uppercase">1. Tầng đọc & lọc cứng (Deterministic)</p>
              <p className="text-slate-700 mt-1">
                PyMuPDF + python-docx · Ẩn PII (Email/SĐT) · Rule Engine lọc năm kinh nghiệm & kỹ năng bắt buộc.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-[#1d4ed8] uppercase">2. Tầng so khớp ngữ nghĩa (Embedding & Baseline)</p>
              <p className="text-slate-700 mt-1">
                Model chính: <code className="px-1.5 py-0.5 bg-white rounded border text-xs">{status?.embedding_model}</code>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Kết hợp TF-IDF Cosine Similarity & độ phủ kỹ năng động theo JD.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-[#1d4ed8] uppercase">3. Tầng phân loại ngành & tự học (Supervised ML)</p>
              <p className="text-slate-700 mt-1">
                Model đang dùng: <b>{metrics.best_model || "Chưa có (.pkl)"}</b> · File: <code className="text-xs">industry_classifier.pkl</code>
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-[#1d4ed8] uppercase">4. Tầng giải thích & gợi ý sửa CV</p>
              <p className="text-slate-700 mt-1">{status?.llm_model}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">So sánh 3 thuật toán phân loại</h2>
            <button
              type="button"
              onClick={handleRetrain}
              disabled={retraining}
              className="px-3.5 py-2 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              {retraining ? "Đang train lại..." : "Train lại từ CV đã duyệt"}
            </button>
          </div>

          {message && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {comparison.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparison}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="model" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 1]} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="accuracy" name="Accuracy" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="macro_f1" name="Macro-F1" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Chưa có dữ liệu so sánh. Hãy chạy script train_classifier.py.</p>
          )}
        </div>
      </div>

      {industries.length > 0 && (
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Danh sách ngành nghề model đang nhận diện ({industries.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {industries.map((ind) => (
              <span key={ind} className="px-3 py-1 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-medium">
                {ind}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Chuyển đổi Model mặc định cho HR & Ứng viên</h2>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium ${
              status?.ollama_running ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
            }`}
          >
            Ollama Local: {status?.ollama_running ? `Đang chạy (${status.ollama_model})` : "Chưa bật"}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Model So khớp Ngữ nghĩa (Embedding)</label>
            <select
              value={selectedEmbedding}
              onChange={(e) => {
                setSelectedEmbedding(e.target.value);
                localStorage.setItem("ai_embedding_model", e.target.value);
                setMessage("Đã lưu cấu hình Model Embedding mặc định.");
              }}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm bg-white"
            >
              {(status?.available_embedding_models || []).map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Model Giải thích & Câu hỏi PV</label>
            <select
              value={selectedExplainer}
              onChange={(e) => {
                setSelectedExplainer(e.target.value);
                localStorage.setItem("ai_explainer_mode", e.target.value);
                setMessage("Đã lưu cấu hình Model Giải thích mặc định.");
              }}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm bg-white"
            >
              {(status?.available_explainers || []).map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
