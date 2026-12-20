import { useState } from "react";
import { loginUser } from "../api/client";

export default function LoginPage({ onSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const user = await loginUser(username, password);
      onSuccess(user);
    } catch (err) {
      setError(err?.response?.data?.detail || "Tài khoản hoặc mật khẩu không đúng.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, #0f172a, #1d4ed8)" }}
    >
      <div className="w-full max-w-[420px] bg-white p-8 rounded-[18px] shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
        <h1 className="text-2xl font-bold text-[#1d4ed8] mb-2">AI CV Screener</h1>
        <p className="text-sm text-slate-500 mb-6">
          Đăng nhập để lọc, chấm điểm và tối ưu hồ sơ ứng viên.
        </p>

        {error && (
          <div className="mb-4 px-3.5 py-3 rounded-[10px] bg-red-100 border border-red-200 text-red-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5">
              Tài khoản
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              placeholder="Nhập tài khoản (VD: admin)"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5">
              Mật khẩu
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-[10px] px-3 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>
      </div>
    </div>
  );
}
