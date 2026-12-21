import { useEffect, useState } from "react";
import { fetchMe, logoutUser } from "./api/client";
import LoginPage from "./pages/LoginPage";
import CandidatePage from "./pages/CandidatePage";
import HrDashboard from "./pages/HrDashboard";
import BenchmarkPage from "./pages/BenchmarkPage";
import AiModelsPage from "./pages/AiModelsPage";

const NAV_ITEMS = [
  { id: "hr", label: "Lọc & Xếp hạng CV", eyebrow: "BẢNG ĐIỀU KHIỂN HR" },
  { id: "candidate", label: "Kiểm tra & Tối ưu CV", eyebrow: "HỖ TRỢ ỨNG VIÊN" },
  { id: "models", label: "Mô hình & Huấn luyện AI", eyebrow: "QUẢN LÝ MÔ HÌNH" },
  { id: "benchmark", label: "Đánh giá & Đối chiếu AI", eyebrow: "THỰC NGHIỆM BENCHMARK" },
];

function NavIcon({ id }) {
  const cls = "w-[18px] h-[18px] shrink-0";
  if (id === "hr") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (id === "candidate") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <path d="m9 15 2 2 4-4" />
      </svg>
    );
  }
  if (id === "models") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <path d="M15 2v2M9 2v2M15 20v2M9 20v2M2 9h2M2 15h2M20 9h2M20 15h2" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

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
          <div className="flex items-center justify-center mb-7">
            <div
              title="AI CV Screener"
              className="w-12 h-12 rounded-2xl bg-[#2563eb] text-white flex items-center justify-center shadow-lg shadow-blue-600/30"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <circle cx="11.5" cy="14.5" r="2.5" />
                <path d="M13.5 16.5 16 19" />
              </svg>
            </div>
          </div>

          <nav className="flex flex-wrap md:flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 text-left px-3 py-2.5 rounded-[10px] text-sm transition cursor-pointer ${
                  tab === item.id
                    ? "bg-[#1d4ed8] text-white font-medium"
                    : "text-slate-300 hover:bg-[#1d4ed8]/60 hover:text-white"
                }`}
              >
                <NavIcon id={item.id} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="mt-6 w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-slate-200 hover:bg-slate-300 text-slate-900 text-sm font-medium transition cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span>Đăng xuất</span>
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
        {tab === "models" && <AiModelsPage />}
        {tab === "benchmark" && <BenchmarkPage />}
      </main>
    </div>
  );
}
