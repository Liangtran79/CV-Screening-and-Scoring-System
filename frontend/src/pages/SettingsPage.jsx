import { useEffect, useState } from "react";
import { fetchAiStatus, fetchBenchmark } from "../api/client";

const DEFAULT_SETTINGS = {
  embeddingModel: "paraphrase-multilingual-MiniLM-L12-v2",
  explainerMode: "rule",
  semanticWeight: 0.5,
  skillWeight: 0.35,
  tfidfWeight: 0.15,
  passThreshold: 75,
  considerThreshold: 50,
  topExplainCount: 5,
  anonymizePii: true,
  autoSaveCv: true,
};

function loadSaved() {
  try {
    const raw = localStorage.getItem("aipso_advanced_settings");
    const base = raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    const emb = localStorage.getItem("ai_embedding_model");
    const exp = localStorage.getItem("ai_explainer_mode");
    if (emb) base.embeddingModel = emb;
    if (exp) base.explainerMode = exp;
    return base;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export default function SettingsPage() {
  const [cfg, setCfg] = useState(loadSaved);
  const [aiStatus, setAiStatus] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [runningBench, setRunningBench] = useState(false);

  useEffect(() => {
    fetchAiStatus().then(setAiStatus).catch(() => {});
  }, []);

  function saveConfig(e) {
    e?.preventDefault();
    localStorage.setItem("aipso_advanced_settings", JSON.stringify(cfg));
    localStorage.setItem("ai_embedding_model", cfg.embeddingModel);
    localStorage.setItem("ai_explainer_mode", cfg.explainerMode);
    setSavedMsg("Đã lưu cấu hình tùy chỉnh chuyên sâu.");
    setTimeout(() => setSavedMsg(""), 3000);
  }

  function resetDefaults() {
    setCfg({ ...DEFAULT_SETTINGS });
    localStorage.setItem("aipso_advanced_settings", JSON.stringify(DEFAULT_SETTINGS));
    localStorage.setItem("ai_embedding_model", DEFAULT_SETTINGS.embeddingModel);
    localStorage.setItem("ai_explainer_mode", DEFAULT_SETTINGS.explainerMode);
    setSavedMsg("Đã khôi phục toàn bộ thông số mặc định.");
    setTimeout(() => setSavedMsg(""), 3000);
  }

  async function handleRebuildBenchmark() {
    setRunningBench(true);
    setSavedMsg("");
    try {
      const res = await fetchBenchmark(true);
      setSavedMsg(`Đã chạy lại Benchmark thành công trên ${res.dataset_size} cặp mẫu.`);
    } catch {
      setSavedMsg("Không thể chạy lại Benchmark lúc này.");
    } finally {
      setRunningBench(false);
    }
  }

  const weightSum = (Number(cfg.semanticWeight) + Number(cfg.skillWeight) + Number(cfg.tfidfWeight)).toFixed(2);

  return (
    <form onSubmit={saveConfig} className="space-y-6">
      {savedMsg && (
        <div className="p-3.5 rounded-[14px] bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          ✓ {savedMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">1. Cấu hình Model AI & Kết nối</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                aiStatus?.ollama_running ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
              }`}
            >
              Ollama: {aiStatus?.ollama_running ? "Sẵn sàng" : "Chưa bật"}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Model Embedding mặc định (So khớp ngữ nghĩa)
            </label>
            <select
              value={cfg.embeddingModel}
              onChange={(e) => setCfg({ ...cfg, embeddingModel: e.target.value })}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm bg-white"
            >
              {(
                aiStatus?.available_embedding_models || [
                  { id: "paraphrase-multilingual-MiniLM-L12-v2", label: "MiniLM-L12 Đa ngữ (Nhanh)" },
                  { id: "intfloat/multilingual-e5-small", label: "Multilingual-E5 Small (Cân bằng)" },
                  { id: "BAAI/bge-m3", label: "BGE-M3 Đa ngữ (Chính xác cao)" },
                  { id: "tfidf-only", label: "TF-IDF Thuần (Siêu nhanh)" },
                ]
              ).map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chế độ Giải thích & Trợ lý Chatbox
            </label>
            <select
              value={cfg.explainerMode}
              onChange={(e) => setCfg({ ...cfg, explainerMode: e.target.value })}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm bg-white"
            >
              <option value="rule">Rule-based (0đ, phản hồi tức thì)</option>
              <option value="ollama">Ollama Local ({aiStatus?.ollama_model || "qwen2.5:7b"})</option>
              <option value="cloud">Cloud LLM ({aiStatus?.llm_model || "API Key trong .env"})</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Số lượng Top CV gọi LLM giải thích sâu mỗi đợt lọc
            </label>
            <input
              type="number"
              min="1"
              max="20"
              value={cfg.topExplainCount}
              onChange={(e) => setCfg({ ...cfg, topExplainCount: Number(e.target.value) })}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">2. Trọng số & Ngưỡng đánh giá</h2>
            <span className="text-xs text-slate-500">Tổng trọng số: <b>{weightSum}</b></span>
          </div>

          <div className="space-y-3">
            {[
              { key: "semanticWeight", label: "Trọng số Ngữ nghĩa (Sentence-BERT)" },
              { key: "skillWeight", label: "Trọng số Kỹ năng bắt buộc (Rule)" },
              { key: "tfidfWeight", label: "Trọng số Từ khóa (TF-IDF)" },
            ].map((w) => (
              <div key={w.key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">{w.label}</span>
                  <b className="text-[#1d4ed8]">{cfg[w.key]}</b>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={cfg[w.key]}
                  onChange={(e) => setCfg({ ...cfg, [w.key]: Number(e.target.value) })}
                  className="w-full accent-[#2563eb]"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngưỡng Phù hợp cao (%)</label>
              <input
                type="number"
                min="50"
                max="100"
                value={cfg.passThreshold}
                onChange={(e) => setCfg({ ...cfg, passThreshold: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngưỡng Cân nhắc (%)</label>
              <input
                type="number"
                min="10"
                max="80"
                value={cfg.considerThreshold}
                onChange={(e) => setCfg({ ...cfg, considerThreshold: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-[10px] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[18px] shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-4">
        <h2 className="text-base font-bold text-slate-900">3. Quyền riêng tư & Quản trị dữ liệu</h2>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.anonymizePii}
              onChange={(e) => setCfg({ ...cfg, anonymizePii: e.target.checked })}
              className="mt-1 accent-[#2563eb]"
            />
            <div>
              <p className="font-semibold text-slate-900">Ẩn thông tin cá nhân (Blind Screening)</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Che Email và SĐT trước khi đưa qua AI chấm điểm và lưu tập huấn luyện.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.autoSaveCv}
              onChange={(e) => setCfg({ ...cfg, autoSaveCv: e.target.checked })}
              className="mt-1 accent-[#2563eb]"
            />
            <div>
              <p className="font-semibold text-slate-900">Tự động lưu CV vào kho dữ liệu AI</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Lưu bản ẩn danh của CV vào bảng Resume để HR duyệt và retrain định kỳ.
              </p>
            </div>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRebuildBenchmark}
              disabled={runningBench}
              className="px-3.5 py-2 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {runningBench ? "Đang chạy lại Benchmark..." : "Làm mới Benchmark AI"}
            </button>
            <button
              type="button"
              onClick={resetDefaults}
              className="px-3.5 py-2 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Khôi phục mặc định
            </button>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold cursor-pointer"
          >
            Lưu cấu hình
          </button>
        </div>
      </div>
    </form>
  );
}
