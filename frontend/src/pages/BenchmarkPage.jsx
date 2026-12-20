import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchBenchmark } from "../api/client";

export default function BenchmarkPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load(rerun = false) {
    setLoading(true);
    try {
      setData(await fetchBenchmark(rerun));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(false);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">So sánh mô hình: Baseline (TF-IDF) vs. Hybrid (Sentence-BERT)</h2>
        <button onClick={() => load(true)} disabled={loading} className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-sm hover:bg-slate-700 disabled:opacity-50">
          {loading ? "Đang chạy lại..." : "Chạy lại Benchmark"}
        </button>
      </div>

      {data && (
        <>
          <div className="bg-white p-5 rounded-xl border border-slate-200 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.metrics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="model_name" />
                <YAxis domain={[0, 1]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="precision_at_3" name="Precision@3" fill="#4f46e5" />
                <Bar dataKey="precision_at_5" name="Precision@5" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <h3 className="text-sm font-semibold mb-2">Phân tích ca lỗi ({data.error_cases.length} / {data.dataset_size} mẫu)</h3>
            {data.error_cases.length === 0 ? (
              <p className="text-sm text-emerald-700">Không có ca lệch ngưỡng trên tập benchmark hiện tại.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {data.error_cases.map((e) => (
                  <li key={e.pair_id} className="p-2 bg-rose-50 rounded border border-rose-100">
                    <b>{e.pair_id}</b> (nhãn={e.expected_label}, điểm={e.predicted_score}): {e.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
