import { useEffect, useRef, useState } from "react";
import { sendAiChat } from "../api/client";
import botIcon from "../assets/chatbot-icon.jpg";

const PROMPTS_BY_AUDIENCE = {
  client: [
    "KCV đang tuyển vị trí nào?",
    "Hỗ trợ nộp CV định dạng gì?",
    "Cách AI chấm điểm ATS?",
    "Liên hệ bộ phận tuyển dụng?",
  ],
  admin: [
    "Tóm tắt CV vừa quét gần nhất",
    "Top ứng viên đợt lọc HR gần nhất?",
    "Hệ thống đang dùng model AI nào?",
  ],
};

const WELCOME_BY_AUDIENCE = {
  client:
    "Xin chào! Tôi là KAL, trợ lý tuyển dụng KCV. Bạn có thể hỏi về vị trí Full-Time đang mở, cách nộp CV (PDF/Ảnh) hoặc cách AI chấm điểm ATS.",
  admin:
    "Xin chào! Tôi là KAL (Chế độ Quản trị HR). Bạn có thể hỏi tôi về CV vừa quét, kết quả lọc HR hoặc mô hình AI đang chạy.",
};

export default function ChatWidget({ audience = "client" }) {
  const isAdmin = audience === "admin";
  const quickPrompts = PROMPTS_BY_AUDIENCE[isAdmin ? "admin" : "client"];
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("kal_theme") === "dark");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const [messages, setMessages] = useState([
    { role: "assistant", text: WELCOME_BY_AUDIENCE[isAdmin ? "admin" : "client"] },
  ]);

  useEffect(() => {
    setMessages([{ role: "assistant", text: WELCOME_BY_AUDIENCE[isAdmin ? "admin" : "client"] }]);
  }, [isAdmin]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, sending]);

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem("kal_theme", next ? "dark" : "light");
      return next;
    });
  }

  async function send(text) {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    setMessages((prev) => [...prev, { role: "user", text: msg }]);
    if (!text) setInput("");
    setSending(true);
    try {
      const mode = localStorage.getItem("ai_explainer_mode") || "auto";
      const res = await sendAiChat(msg, mode, audience);
      setMessages((prev) => [...prev, { role: "assistant", text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "KAL chưa kết nối được tới máy chủ. Hãy thử lại sau." },
      ]);
    } finally {
      setSending(false);
    }
  }

  const glassShellStyle = dark
    ? {
        background: "linear-gradient(160deg, rgba(28,30,38,0.78), rgba(14,16,22,0.72))",
        backdropFilter: "blur(32px) saturate(200%)",
        WebkitBackdropFilter: "blur(32px) saturate(200%)",
        border: "1px solid rgba(255,255,255,0.18)",
        boxShadow:
          "0 28px 70px rgba(0,0,0,0.48), inset 0 1px 1px rgba(255,255,255,0.32), inset 0 -1px 1px rgba(255,255,255,0.08)",
      }
    : {
        background: "linear-gradient(160deg, rgba(255,255,255,0.68), rgba(236,242,255,0.52))",
        backdropFilter: "blur(32px) saturate(200%)",
        WebkitBackdropFilter: "blur(32px) saturate(200%)",
        border: "1px solid rgba(255,255,255,0.75)",
        boxShadow:
          "0 24px 60px rgba(15,23,42,0.20), inset 0 1px 1px rgba(255,255,255,0.95), inset 0 -1px 1px rgba(255,255,255,0.35)",
      };

  const dockStyle = dark
    ? {
        background: "rgba(30, 33, 42, 0.58)",
        backdropFilter: "blur(24px) saturate(190%)",
        WebkitBackdropFilter: "blur(24px) saturate(190%)",
        border: "1px solid rgba(255,255,255,0.18)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), 0 10px 28px rgba(0,0,0,0.38)",
      }
    : {
        background: "rgba(255, 255, 255, 0.55)",
        backdropFilter: "blur(24px) saturate(190%)",
        WebkitBackdropFilter: "blur(24px) saturate(190%)",
        border: "1px solid rgba(255,255,255,0.85)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.95), 0 10px 28px rgba(15,23,42,0.10)",
      };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div
          className="relative mb-3 w-[375px] max-w-[calc(100vw-24px)] h-[520px] rounded-[30px] overflow-hidden"
          style={glassShellStyle}
        >
          {/* Messages chạy xuyên qua bên dưới Header & Footer và mờ dần ở 2 đầu */}
          <div
            className="absolute inset-0 px-4 pt-[84px] pb-[108px] overflow-y-auto no-scrollbar space-y-2.5"
            style={{
              maskImage: "linear-gradient(to bottom, transparent 0%, black 14%, black 82%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 14%, black 82%, transparent 100%)",
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[84%] px-3.5 py-2 text-[13px] leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-[#007aff]/90 text-white rounded-[20px] rounded-br-[5px] shadow-[0_4px_14px_rgba(0,122,255,0.3)]"
                      : dark
                        ? "bg-white/14 text-slate-100 border border-white/15 rounded-[20px] rounded-bl-[5px]"
                        : "bg-white/80 text-slate-900 border border-white/90 rounded-[20px] rounded-bl-[5px] shadow-[0_2px_10px_rgba(15,23,42,0.06)]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div
                  className={`px-3.5 py-2.5 rounded-[20px] rounded-bl-[5px] flex items-center gap-1 ${
                    dark ? "bg-white/14 border border-white/15" : "bg-white/80 border border-white/90"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Floating Liquid Glass Header */}
          <div
            className="absolute top-2.5 inset-x-2.5 z-20 px-3.5 py-2.5 rounded-[22px] flex items-center justify-between"
            style={dockStyle}
          >
            <div className="flex items-center gap-2.5">
              <div className="relative w-9 h-9 rounded-full overflow-hidden ring-1 ring-white/40 shrink-0">
                <img src={botIcon} alt="KAL" className="w-full h-full object-cover scale-[1.28]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-bold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
                    KAL
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#34c759]" />
                </div>
                <span className={`block text-[11px] ${dark ? "text-slate-300" : "text-slate-500"}`}>
                  {isAdmin ? "Trợ lý Quản trị HR · KCV" : "Tư vấn Ứng viên · KCV"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={dark}
                onClick={toggleTheme}
                title={dark ? "Chuyển nền Sáng" : "Chuyển nền Tối"}
                aria-label={dark ? "Chuyển nền Sáng" : "Chuyển nền Tối"}
                className="relative w-[68px] h-7 rounded-full p-0.5 flex items-center transition-all duration-300 cursor-pointer shrink-0"
                style={{
                  background: dark
                    ? "linear-gradient(120deg, rgba(255,255,255,0.12), rgba(37,99,235,0.52))"
                    : "linear-gradient(120deg, rgba(249,115,22,0.42), rgba(255,255,255,0.55))",
                  border: dark ? "1px solid rgba(255,255,255,0.22)" : "1px solid rgba(255,255,255,0.85)",
                  boxShadow: "inset 0 1px 1px rgba(255,255,255,0.6), 0 4px 12px rgba(15,23,42,0.12)",
                }}
              >
                <span
                  className={`absolute text-[10px] font-semibold transition-opacity duration-200 ${
                    dark ? "left-2.5 text-slate-200 opacity-100" : "right-2.5 text-slate-700 opacity-100"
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
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng KAL"
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition cursor-pointer ${
                  dark ? "bg-white/10 hover:bg-white/20 text-slate-200" : "bg-black/5 hover:bg-black/10 text-slate-600"
                }`}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Floating Liquid Glass Footer (Quick Pills + Input) */}
          <div className="absolute bottom-2.5 inset-x-2.5 z-20 space-y-1.5">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar px-0.5">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-medium backdrop-blur-md transition cursor-pointer ${
                    dark
                      ? "bg-white/14 hover:bg-white/22 text-slate-200 border border-white/18"
                      : "bg-white/70 hover:bg-white/95 text-slate-700 border border-white/85 shadow-xs"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <div
                className="flex items-center gap-2 rounded-full pl-4 pr-1.5 py-1.5"
                style={dockStyle}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Nhắn tin với KAL..."
                  className={`flex-1 bg-transparent text-[13px] focus:outline-none ${
                    dark ? "text-white placeholder:text-slate-400" : "text-slate-900 placeholder:text-slate-500"
                  }`}
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Gửi tin nhắn"
                  className="w-7 h-7 rounded-full bg-[#007aff] hover:bg-[#0062cc] text-white flex items-center justify-center transition disabled:opacity-35 cursor-pointer shrink-0"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                    <line x1="12" y1="19" x2="12" y2="5" />
                    <polyline points="5 12 12 5 19 12" />
                  </svg>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Mở trợ lý KAL"
        title="Trò chuyện với KAL"
        className="w-14 h-14 rounded-full shadow-[0_12px_32px_rgba(0,122,255,0.34)] hover:scale-105 transition-transform ml-auto overflow-hidden cursor-pointer flex items-center justify-center bg-white ring-2 ring-white/80"
      >
        <img src={botIcon} alt="KAL" className="w-full h-full object-cover scale-[1.28]" />
      </button>
    </div>
  );
}
