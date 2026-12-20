import { useEffect, useState } from "react";
import { fetchMe, logoutUser } from "./api/client";
import LoginPage from "./pages/LoginPage";
import CandidatePage from "./pages/CandidatePage";
import HrDashboard from "./pages/HrDashboard";
import BenchmarkPage from "./pages/BenchmarkPage";

const NAV_ITEMS = [
  { id: "hr", label: "Tổng quan & Lọc CV", eyebrow: "QUẢN TRỊ TUYỂN DỤNG" },
  { id: "candidate", label: "Kiểm tra CV (Ứng viên)", eyebrow: "TỐI ƯU HỒ SƠ ATS" },
  { id: "benchmark", label: "Benchmark mô hình AI", eyebrow: "ĐÁNH GIÁ ĐỘ CHÍNH XÁC" },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState("hr");

  useEffect(() => {
    fetchMe()
      .then((u) => {
        setUser(u);
        setTab(u.role === "HR" ? "hr" : "candidate");
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  function handleLoginSuccess(u) {
    setUser(u);
    setTab(u.role === "HR" ? "hr" : "candidate");
  }

  async function handleLogout() {
    await logoutUser().catch(() => {});
    setUser(null);
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#eef2f7] flex items-center justify-center text-sm text-slate-500">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={handleLoginSuccess} />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#eef2f7] text-slate-800 md:flex">
      <aside className="bg-[#0f172a] text-white p-5 md:w-[260px] md:fixed md:inset-y-0 md:left-0 flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex items-center gap-3 mb-7">
            <div className="w-11 h-11 rounded-xl bg-[#2563eb] flex items-center justify-center font-bold text-lg shrink-0">
              AI
            </div>
            <div>
              <strong className="block text-sm font-bold leading-tight">CV Screener</strong>
              <small className="block text-[11px] text-slate-400 mt-0.5">
                Django · NLP & ML
              </small>
            </div>
          </div>

          <nav className="flex flex-wrap md:flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`text-left px-3 py-2.5 rounded-[10px] text-sm transition cursor-pointer ${
                  tab === item.id
                    ? "bg-[#1d4ed8] text-white font-medium"
                    : "text-slate-300 hover:bg-[#1d4ed8]/60 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="mt-6 w-full text-left px-3.5 py-2.5 rounded-[10px] bg-slate-200 hover:bg-slate-300 text-slate-900 text-sm font-medium transition cursor-pointer"
        >
          Đăng xuất
        </button>
      </aside>

      <main className="flex-1 md:ml-[260px] p-4 sm:p-7 min-w-0">
        <header className="bg-white rounded-[18px] px-6 py-5 shadow-[0_8px_30px_rgba(15,23,42,0.06)] mb-6">
          <small className="block text-[11px] font-bold tracking-[0.12em] text-slate-500 mb-1.5">
            {currentNav.eyebrow}
          </small>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">{currentNav.label}</h1>
          <p className="text-sm text-slate-500">
            {user.username} ({user.role}) · Giờ Việt Nam (UTC+7)
          </p>
        </header>

        {tab === "hr" && <HrDashboard />}
        {tab === "candidate" && <CandidatePage />}
        {tab === "benchmark" && <BenchmarkPage />}
      </main>
    </div>
  );
}
