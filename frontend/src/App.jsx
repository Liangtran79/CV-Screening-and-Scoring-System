import { useEffect, useRef, useState } from "react";
import { fetchMe, logoutUser } from "./api/client";
import LoginPage from "./pages/LoginPage";
import LandingPage from "./pages/LandingPage";
import CandidatePage from "./pages/CandidatePage";
import CandidateCheckPage from "./pages/CandidateCheckPage";
import HrDashboard from "./pages/HrDashboard";
import BenchmarkPage from "./pages/BenchmarkPage";
import AiModelsPage from "./pages/AiModelsPage";
import HistoryPage from "./pages/HistoryPage";
import SettingsPage from "./pages/SettingsPage";
import ChatWidget from "./components/ChatWidget";
import kcvLogo from "./assets/kcv-logo.png";
import avatarK from "./assets/avatars/k.png";
import avatarC from "./assets/avatars/c.png";
import avatarV from "./assets/avatars/v.png";
import avatarA from "./assets/avatars/a.png";

const AVATAR_BADGES = { K: avatarK, C: avatarC, V: avatarV, A: avatarA };

const NAV_ITEMS = [
  { id: "hr", label: "Lọc & Xếp hạng CV", eyebrow: "BẢNG ĐIỀU KHIỂN HR" },
  { id: "candidate", label: "Kiểm tra & Tối ưu CV", eyebrow: "HỖ TRỢ ỨNG VIÊN" },
  { id: "history", label: "Lịch sử tra cứu", eyebrow: "TRA CỨU HỒ SƠ ĐÃ QUÉT" },
  { id: "models", label: "Mô hình & Huấn luyện AI", eyebrow: "QUẢN LÝ MÔ HÌNH" },
  { id: "benchmark", label: "Đánh giá & Đối chiếu AI", eyebrow: "THỰC NGHIỆM BENCHMARK" },
  { id: "settings", label: "Tùy chỉnh chuyên sâu", eyebrow: "CẤU HÌNH HỆ THỐNG" },
  { id: "candidate-portal", label: "Kiểm tra CV (Ứng viên)", eyebrow: "CỔNG ỨNG VIÊN KCV" },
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
  if (id === "history") {
  return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    );
  }
  if (id === "settings") {
  return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    );
  }
  if (id === "candidate-portal") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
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
  const [authView, setAuthView] = useState("landing"); // "landing" | "login" | "register"
  const [tab, setTab] = useState("hr");
  const [historyTarget, setHistoryTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
  return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function openHistory(target) {
    setHistoryTarget(target);
    setTab("history");
  }

  function handleTopSearch(e) {
    e.preventDefault();
    openHistory(searchQuery.trim() ? { query: searchQuery.trim() } : null);
  }

  useEffect(() => {
    fetchMe()
      .then((u) => {
        setUser(u);
        setTab(u.role === "HR" ? "hr" : "candidate-portal");
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  function handleLoginSuccess(u) {
    setUser(u);
    setTab(u.role === "HR" ? "hr" : "candidate-portal");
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
    if (authView === "landing") {
      return <LandingPage onOpenAuth={(nextMode) => setAuthView(nextMode)} />;
    }
  return (
      <LoginPage
        initialMode={authView === "register" ? "register" : "login"}
        onBack={() => setAuthView("landing")}
        onSuccess={handleLoginSuccess}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];
  const initialChar = (user.username || "A")[0].toUpperCase();
  const avatarImg = AVATAR_BADGES[initialChar] || (user.role === "HR" ? avatarA : avatarK);

  return (
    <div className="min-h-screen bg-[#eef2f7] text-slate-800 md:flex">
      <aside className="bg-[#0f172a] text-white p-5 md:w-[260px] md:fixed md:inset-y-0 md:left-0 flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="-mx-5 -mt-5 mb-6 px-5 py-3.5 bg-white flex items-center justify-center border-b border-slate-200">
            <img
              src={kcvLogo}
              alt="KCV Logo"
              title="KCV · AI CV Screener"
              className="h-11 w-full object-contain"
            />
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
        {/* Thanh tác vụ & tìm kiếm tách riêng phía trên */}
        <div className="bg-white rounded-[16px] px-4 sm:px-5 py-2.5 shadow-[0_6px_24px_rgba(15,23,42,0.05)] mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 flex justify-start min-w-[240px]">
            <form
              onSubmit={handleTopSearch}
              className="w-full max-w-lg flex items-center gap-2 rounded-[12px] bg-slate-50/90 border border-blue-200/80 pl-3.5 pr-1.5 py-1.5 focus-within:bg-white focus-within:border-[#2563eb] focus-within:ring-4 focus-within:ring-blue-500/10 transition"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm CV, kỹ năng hoặc lịch sử quét..."
                className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="w-8 h-8 rounded-[9px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center shrink-0 shadow-xs transition cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
            </form>
          </div>
          <div ref={menuRef} className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTab(user.role === "HR" ? "hr" : "candidate-portal")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 shadow-xs transition cursor-pointer"
            >
              <svg className="w-4 h-4 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="M12 11v6M9 14h6" />
              </svg>
              <span>{user.role === "HR" ? "Tạo đợt lọc CV" : "Quét CV mới"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab("history")}
              title="Lịch sử tra cứu"
              aria-label="Lịch sử tra cứu"
              className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-700 flex items-center justify-center transition cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <line x1="8" y1="9" x2="16" y2="9" />
                <line x1="8" y1="13" x2="13" y2="13" />
              </svg>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                title="Thông báo hệ thống"
                aria-label="Thông báo hệ thống"
                className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-700 flex items-center justify-center transition cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-xl p-4 z-40 text-xs space-y-2">
                  <p className="font-bold text-slate-900">Thông báo hệ thống</p>
                  <div className="p-2.5 rounded-xl bg-slate-50 text-slate-600">
                    Hệ thống chấm điểm ATS &amp; Vision AI sẵn sàng hoạt động.
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Mở menu tài khoản"
                className="relative w-10 h-10 rounded-full hover:brightness-105 transition cursor-pointer"
              >
                <img
                  src={avatarImg}
                  alt={user.username}
                  className="w-full h-full rounded-full object-cover shadow-xs"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#34d399] border-2 border-white" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-3 w-64 rounded-2xl bg-white border border-slate-200/90 shadow-[0_16px_40px_rgba(15,23,42,0.12)] p-5 z-40">
                  <div className="flex flex-col items-center text-center pb-4">
                    <div className="relative w-14 h-14 rounded-full mb-2.5">
                      <img
                        src={avatarImg}
                        alt={user.username}
                        className="w-full h-full rounded-full object-cover shadow-sm"
                      />
                      <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#34d399] border-2 border-white" />
                    </div>
                    <p className="text-base font-bold text-slate-900">{user.username}</p>
                    <p className="text-xs text-slate-500">{user.role}</p>
                  </div>

                  <div className="space-y-1 text-sm text-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setTab("history");
                        setProfileMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
                    >
                      Lịch sử tra cứu
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTab("settings");
                        setProfileMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
                    >
                      Cài đặt hệ thống
                    </button>
                  </div>

                  <div className="border-t border-slate-200 my-3" />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-slate-800 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                  >
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <header className="bg-white rounded-[18px] px-6 py-5 shadow-[0_8px_30px_rgba(15,23,42,0.06)] mb-6">
          <small className="block text-[11px] font-bold tracking-[0.12em] text-slate-500 mb-1.5">
            {currentNav.eyebrow}
          </small>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">{currentNav.label}</h1>
          <p className="text-sm text-slate-500">
            {user.username} ({user.role}) · Giờ Việt Nam (UTC+7)
          </p>
        </header>

        {tab === "hr" && <HrDashboard onOpenHistory={(sessionId) => openHistory({ type: "hr", sessionId })} />}
        {tab === "candidate" && <CandidatePage onOpenHistory={(item) => openHistory({ type: "candidate", item })} />}
        {tab === "history" && <HistoryPage initialSelection={historyTarget} onClearSelection={() => setHistoryTarget(null)} onNavigate={setTab} />}
        {tab === "models" && <AiModelsPage />}
        {tab === "benchmark" && <BenchmarkPage />}
        {tab === "settings" && <SettingsPage />}
        {tab === "candidate-portal" && <CandidateCheckPage onOpenHistory={(item) => openHistory({ type: "candidate", item })} />}
      </main>
      <ChatWidget audience={user.role === "HR" ? "admin" : "client"} />
    </div>
  );
}
