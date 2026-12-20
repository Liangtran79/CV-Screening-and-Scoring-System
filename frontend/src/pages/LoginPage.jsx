import { useState } from "react";
import { loginUser, registerUser } from "../api/client";

export default function LoginPage({ onSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("CANDIDATE");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Vui lòng nhập đầy đủ tài khoản và mật khẩu.");
      return;
    }
    if (isRegister) {
      if (password.length < 6) {
        setError("Mật khẩu phải có ít nhất 6 ký tự.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Mật khẩu nhập lại không khớp.");
        return;
      }
    }

    setLoading(true);
    setError("");
    try {
      const user = isRegister
        ? await registerUser(username.trim(), password, role)
        : await loginUser(username.trim(), password);
      onSuccess(user);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          (isRegister ? "Đăng ký thất bại." : "Tài khoản hoặc mật khẩu không đúng.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, #0f172a, #1d4ed8)" }}
    >
      <div className="w-full max-w-[420px] bg-white p-8 rounded-[18px] shadow-[0_20px_60px_rgba(0,0,0,0.28)]">
        <h1 className="text-2xl font-bold text-[#1d4ed8] mb-5 text-center">
          {isRegister ? "Đăng ký" : "Đăng nhập"}
        </h1>

        {error && (
          <div
            role="alert"
            className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-red-50 border border-red-200 text-red-700 text-sm"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Tài khoản
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError("");
              }}
              className="w-full border border-slate-300 rounded-[10px] px-3.5 py-2.5 text-sm transition focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
              placeholder="Nhập tài khoản"
              autoComplete="username"
              autoFocus
              required
            />
          </div>

          {isRegister && (
            <div>
              <label htmlFor="register-role" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Vai trò
              </label>
              <select
                id="register-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border border-slate-300 rounded-[10px] px-3.5 py-2.5 text-sm bg-white transition focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
              >
                <option value="CANDIDATE">Ứng viên (Kiểm tra & tối ưu CV)</option>
                <option value="HR">HR / Nhà tuyển dụng (Lọc lô CV)</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                className="w-full border border-slate-300 rounded-[10px] pl-3.5 pr-11 py-2.5 text-sm transition focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
                placeholder={isRegister ? "Tối thiểu 6 ký tự" : "Nhập mật khẩu"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.49M1 1l22 22" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {isRegister && (
            <div>
              <label htmlFor="register-confirm" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Nhập lại mật khẩu
              </label>
              <input
                id="register-confirm"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError("");
                }}
                className="w-full border border-slate-300 rounded-[10px] px-3.5 py-2.5 text-sm transition focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/15"
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? isRegister
                ? "Đang tạo tài khoản..."
                : "Đang xác thực..."
              : isRegister
                ? "Đăng ký"
                : "Đăng nhập"}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          {isRegister ? (
            <>
              Đã có tài khoản?{" "}
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-[#2563eb] hover:underline font-semibold cursor-pointer"
              >
                Đăng nhập
              </button>
            </>
          ) : (
            <>
              Chưa có tài khoản?{" "}
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="text-[#2563eb] hover:underline font-semibold cursor-pointer"
              >
                Đăng ký tài khoản mới
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
