import { useEffect, useState } from "react";
import { loginUser, registerUser } from "../api/client";
import loginBg from "../assets/login-bg.jpg";

export default function LoginPage({ onSuccess, initialMode = "login", onBack }) {
  const [mode, setMode] = useState(initialMode); // "login" | "register"

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
  const [dark, setDark] = useState(() => localStorage.getItem("kal_theme") === "dark");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("CANDIDATE");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem("kal_theme", next ? "dark" : "light");
      return next;
    });
  }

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

  const glassCardStyle = dark
    ? {
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04) 50%, rgba(56,189,248,0.12))",
        backdropFilter: "blur(26px) saturate(210%)",
        WebkitBackdropFilter: "blur(26px) saturate(210%)",
        border: "1px solid rgba(255,255,255,0.26)",
        boxShadow:
          "0 30px 80px rgba(0,0,0,0.45), inset 0 1.5px 1px rgba(255,255,255,0.45), inset 0 -1px 1px rgba(255,255,255,0.12)",
      }
    : {
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.46), rgba(255,255,255,0.18) 50%, rgba(186,230,253,0.32))",
        backdropFilter: "blur(26px) saturate(210%)",
        WebkitBackdropFilter: "blur(26px) saturate(210%)",
        border: "1px solid rgba(255,255,255,0.75)",
        boxShadow:
          "0 28px 70px rgba(15,23,42,0.16), inset 0 1.5px 1px rgba(255,255,255,0.95), inset 0 -1px 1px rgba(255,255,255,0.35)",
      };

  const fieldCls = `w-full rounded-2xl px-4 py-2.5 text-sm transition focus:outline-none ${
    dark
      ? "bg-white/12 border border-white/22 text-white placeholder:text-slate-300 focus:border-[#38bdf8] focus:bg-white/18"
      : "bg-white/55 border border-white/85 text-slate-900 placeholder:text-slate-500 focus:border-[#007aff] focus:bg-white/80"
  }`;

  return (
    <div
      className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-cover bg-center transition-all duration-500"
      style={{
        backgroundImage: `url(${loginBg})`,
      }}
    >
      {/* Lớp phủ sáng/tối dịu để giữ tương phản chữ trên nền ảnh */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${
          dark ? "bg-slate-950/65" : "bg-white/15"
        }`}
      />
      {/* Nút quay lại Trang chủ ở góc trên trái */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className={`fixed top-5 left-5 z-20 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md border transition cursor-pointer ${
            dark
              ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
              : "bg-white/65 border-white/85 text-slate-800 hover:bg-white/85"
          }`}
        >
          ← Trang chủ
        </button>
      )}
      {/* Nút gạt Liquid Glass Sáng / Tối ở góc trên */}
      <div className="fixed top-5 right-5 z-20">
        <button
          type="button"
          role="switch"
          aria-checked={dark}
          onClick={toggleTheme}
          title={dark ? "Chuyển nền Sáng" : "Chuyển nền Tối"}
          aria-label={dark ? "Chuyển nền Sáng" : "Chuyển nền Tối"}
          className="relative w-[68px] h-7 rounded-full p-0.5 flex items-center transition-all duration-300 cursor-pointer"
          style={{
            background: dark
              ? "linear-gradient(120deg, rgba(255,255,255,0.12), rgba(37,99,235,0.52))"
              : "linear-gradient(120deg, rgba(249,115,22,0.42), rgba(255,255,255,0.65))",
            border: dark ? "1px solid rgba(255,255,255,0.22)" : "1px solid rgba(255,255,255,0.85)",
            boxShadow: "inset 0 1px 1px rgba(255,255,255,0.6), 0 6px 18px rgba(15,23,42,0.15)",
            backdropFilter: "blur(16px)",
          }}
        >
          <span
            className={`absolute text-[10px] font-semibold ${
              dark ? "left-2.5 text-slate-200" : "right-2.5 text-slate-700"
            }`}
          >
            {dark ? "Tối" : "Sáng"}
          </span>
          <span
            className={`w-[22px] h-[22px] rounded-full flex items-center justify-center text-white transition-transform duration-300 ${
              dark ? "translate-x-[40px]" : "translate-x-0"
            }`}
            style={{
              background: dark
                ? "linear-gradient(135deg, #2563eb, #0ea5e9)"
                : "linear-gradient(135deg, #f97316, #fbbf24)",
              boxShadow: dark
                ? "0 0 12px rgba(37,99,235,0.75), inset 0 1px 1px rgba(255,255,255,0.6)"
                : "0 0 12px rgba(249,115,22,0.65), inset 0 1px 1px rgba(255,255,255,0.7)",
            }}
          >
            {dark ? (
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                <circle cx="12" cy="12" r="4" fill="currentColor" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            )}
          </span>
        </button>
      </div>

      {/* Liquid Glass Login Card */}
      <div className="relative z-10 w-full max-w-[410px] p-8 rounded-[30px]" style={glassCardStyle}>
        <h1 className={`text-2xl font-bold mb-6 text-center tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
          {isRegister ? "Đăng ký" : "Đăng nhập"}
        </h1>

        {error && (
          <div
            role="alert"
            className={`mb-4 px-3.5 py-2.5 rounded-2xl text-xs font-medium border ${
              dark
                ? "bg-red-500/20 border-red-400/30 text-red-200"
                : "bg-red-50/90 border-red-200 text-red-700"
            }`}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-username"
              className={`block text-xs font-semibold mb-1.5 ${dark ? "text-slate-200" : "text-slate-700"}`}
            >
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
              className={fieldCls}
              placeholder="Nhập tài khoản"
              autoComplete="username"
              autoFocus
              required
            />
          </div>

          {isRegister && (
            <div>
              <label
                htmlFor="register-role"
                className={`block text-xs font-semibold mb-1.5 ${dark ? "text-slate-200" : "text-slate-700"}`}
              >
                Vai trò
              </label>
              <select
                id="register-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={`${fieldCls} ${dark ? "[&>option]:bg-slate-900" : ""}`}
              >
                <option value="CANDIDATE">Ứng viên (Kiểm tra & tối ưu CV)</option>
                <option value="HR">HR / Nhà tuyển dụng (Lọc lô CV)</option>
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="login-password"
              className={`block text-xs font-semibold mb-1.5 ${dark ? "text-slate-200" : "text-slate-700"}`}
            >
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
                className={`${fieldCls} pr-11`}
                placeholder={isRegister ? "Tối thiểu 6 ký tự" : "Nhập mật khẩu"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className={`absolute inset-y-0 right-0 px-3.5 flex items-center cursor-pointer ${
                  dark ? "text-slate-300 hover:text-white" : "text-slate-500 hover:text-slate-800"
                }`}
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
              <label
                htmlFor="register-confirm"
                className={`block text-xs font-semibold mb-1.5 ${dark ? "text-slate-200" : "text-slate-700"}`}
              >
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
                className={fieldCls}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#007aff] hover:bg-[#0062cc] text-white text-sm font-semibold shadow-[0_8px_24px_rgba(0,122,255,0.35)] transition disabled:opacity-50 cursor-pointer"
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

        <div
          className={`mt-6 pt-4 border-t text-center text-xs ${
            dark ? "border-white/12 text-slate-300" : "border-black/8 text-slate-600"
          }`}
        >
          {isRegister ? (
            <>
              Đã có tài khoản?{" "}
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-[#007aff] hover:underline font-semibold cursor-pointer"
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
                className="text-[#007aff] hover:underline font-semibold cursor-pointer"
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
