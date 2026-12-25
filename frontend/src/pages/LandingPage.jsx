import { useState } from "react";
import hiringPromo from "../assets/hiring-promo.jpg";
import kcvLogo from "../assets/kcv-logo.png";
import kcvFunnel from "../assets/kcv-funnel.png";
import ChatWidget from "../components/ChatWidget";

const OPEN_POSITIONS = [
  {
    title: "Nhân viên Full-Time · Khối Công nghệ / IT",
    income: "Lên đến 15 triệu đồng",
    type: "Full-Time",
    skills: "Python, React, SQL, Docker",
  },
  {
    title: "Nhân viên Vận hành & Phân tích Dữ liệu",
    income: "10 – 15 triệu đồng",
    type: "Full-Time",
    skills: "Excel, SQL, PowerBI, Giao tiếp",
  },
  {
    title: "Chuyên viên Hỗ trợ Tuyển dụng & Nhân sự",
    income: "9 – 14 triệu đồng",
    type: "Full-Time",
    skills: "Sàng lọc CV, Phỏng vấn, Tin học VP",
  },
];

const FAQS = [
  {
    q: "Tôi có thể nộp CV bằng file ảnh chụp hoặc PDF scan không?",
    a: "Có. Hệ thống hỗ trợ .pdf, .docx, .txt và ảnh (.png, .jpg, .webp). Ảnh CV và PDF scan sẽ được Vision AI đọc theo đúng bố cục cột.",
  },
  {
    q: "AI chấm điểm ứng viên dựa trên tiêu chí nào?",
    a: "Điểm tương thích ATS tổng hợp từ 3 tầng: Ngữ nghĩa (Sentence-BERT), Kỹ năng & Số năm kinh nghiệm (Rule Engine), và Từ khóa chuyên môn (TF-IDF).",
  },
  {
    q: "Thông tin liên hệ trên CV có được bảo mật khi chấm điểm?",
    a: "Có. Hệ thống tự động che Email và Số điện thoại (ẩn PII) trước khi đưa qua mô hình chấm điểm để đảm bảo tính khách quan và bảo mật.",
  },
  {
    q: "Cần hỗ trợ thêm về vị trí tuyển dụng thì liên hệ qua đâu?",
    a: "Bạn có thể gọi trực tiếp hotline 0943 871 327 hoặc gửi email về hello@reallygreatsite.com trong giờ hành chính (Thứ 2 – Thứ 6).",
  },
];

export default function LandingPage({ onOpenAuth }) {
  const [openFaq, setOpenFaq] = useState(0);

  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="min-h-screen bg-[#f4f8ff] text-slate-900">
      {/* Crisp White Sticky Navbar (matching reference #2) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex items-center gap-2 text-left cursor-pointer shrink-0"
            >
              <img
                src={kcvLogo}
                alt="KCV Logo"
                className="h-8 w-auto object-contain"
              />
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
              <button type="button" onClick={() => scrollToSection("positions")} className="hover:text-[#22b559] transition cursor-pointer">
                Vị trí tuyển dụng
              </button>
              <button type="button" onClick={() => scrollToSection("workflow")} className="hover:text-[#22b559] transition cursor-pointer">
                Quy trình AI
              </button>
              <button type="button" onClick={() => scrollToSection("faq")} className="hover:text-[#22b559] transition cursor-pointer">
                Hỗ trợ &amp; FAQ
              </button>
              <button type="button" onClick={() => scrollToSection("footer")} className="hover:text-[#22b559] transition cursor-pointer">
                Liên hệ
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-white">
              Tiếng Việt <span className="text-slate-400">▾</span>
            </span>
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-3 py-2 text-sm font-semibold text-[#22b559] hover:text-[#1ca04e] transition cursor-pointer"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#22b559] hover:bg-[#1ca04e] shadow-xs transition cursor-pointer"
            >
              Đăng ký
            </button>
          </div>
        </div>
      </header>

      {/* KCV Hero Section */}
      <div
        className="relative overflow-hidden border-b border-emerald-100/70"
        style={{ background: "linear-gradient(135deg, #e6f9ed 0%, #eaf4ff 55%, #e4efff 100%)" }}
      >
        <section className="relative pt-10 pb-14 lg:py-16">
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08]">
                <span className="block text-[#22b559]">Smart Hire.</span>
                <span className="block text-[#1a56db] mt-1">Better Teams.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-md leading-relaxed">
                Sàng lọc &amp; chấm điểm CV bằng AI giúp quyết định tuyển dụng nhanh hơn, công bằng hơn — không còn lọc hồ sơ thủ công.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth("register")}
                  className="px-7 py-3 rounded-full bg-[#22b559] hover:bg-[#1ca04e] hover:-translate-y-0.5 text-white font-semibold text-sm shadow-lg shadow-emerald-600/25 transition cursor-pointer"
                >
                  Dùng thử miễn phí
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("workflow")}
                  className="px-7 py-3 rounded-full bg-white/95 hover:bg-white hover:-translate-y-0.5 text-slate-800 font-semibold text-sm border border-slate-200 shadow-xs transition cursor-pointer"
                >
                  Xem quy trình AI
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-500 font-medium pt-1">
                Được tin dùng bởi đội ngũ tuyển dụng · Chuẩn ATS · Ẩn PII tự động
              </p>
            </div>

            <div className="lg:col-span-7 flex justify-center lg:justify-end">
              <div className="kcv-float relative w-full max-w-[560px]">
                <img
                  src={kcvFunnel}
                  alt="KCV AI CV Screening Pipeline"
                  className="w-full h-auto object-contain block"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Hero Section (WE'RE HIRING + Promo Poster) */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-25"
          style={{ background: "radial-gradient(circle, #0ea5e9 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute top-10 right-0 w-[440px] h-[440px] rounded-full blur-3xl opacity-20"
          style={{ background: "radial-gradient(circle, #10b981 0%, transparent 70%)" }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 lg:py-14 grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero: Clean & Concise */}
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 text-[#15803d] text-xs font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[#22b559]" />
              ĐANG TUYỂN DỤNG · FULL-TIME
            </span>

            <div className="space-y-3">
              <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-slate-900">
                <span className="text-[#1a56db]">WE&apos;RE </span>
                <span className="text-[#22b559]">HIRING</span>
              </h2>
              <p className="text-lg sm:text-xl font-semibold text-slate-700">
                Nhân viên Full-Time · Thu nhập đến 15 triệu đồng
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                Tải CV (PDF, Word hoặc Ảnh chụp) để hệ thống AI chấm điểm độ phù hợp, gợi ý cải thiện và kết nối phỏng vấn nhanh chóng.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="px-7 py-3 rounded-full bg-[#22b559] hover:bg-[#1ca04e] hover:-translate-y-0.5 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition cursor-pointer"
              >
                Nộp &amp; Kiểm tra CV ngay →
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("positions")}
                className="px-7 py-3 rounded-full font-semibold text-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 shadow-xs transition cursor-pointer"
              >
                Xem vị trí đang mở
              </button>
            </div>
          </div>

          {/* Right Hero: Hiring Promo Poster */}
          <div className="lg:col-span-6 flex justify-center">
            <div
              onClick={() => onOpenAuth("register")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenAuth("register");
                }
              }}
              className="group relative w-full max-w-[500px] rounded-3xl overflow-hidden bg-white border border-sky-100 shadow-2xl shadow-sky-900/15 cursor-pointer transition duration-300 hover:-translate-y-1"
            >
              <img
                src={hiringPromo}
                alt="We're Hiring Nhân Viên Full-Time - Thu nhập lên đến 15 triệu đồng"
                className="w-full h-auto block object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Open Positions matching poster */}
      <section id="positions" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-[#0369a1] mb-2">
            CƠ HỘI NGHỀ NGHIỆP
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Vị trí Full-Time đang tuyển</h2>
          <p className="text-sm mt-2 text-slate-600">
            Thu nhập hấp dẫn lên đến 15 triệu đồng · Môi trường chuyên nghiệp · Phỏng vấn nhanh qua hệ thống AI.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {OPEN_POSITIONS.map((pos) => (
            <div
              key={pos.title}
              className="p-6 rounded-2xl border bg-white border-sky-100 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                    {pos.type}
                  </span>
                  <span className="text-xs font-bold text-[#0284c7]">{pos.income}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{pos.title}</h3>
                <p className="text-xs text-slate-500">
                  Kỹ năng ưu tiên: <span className="text-slate-700 font-medium">{pos.skills}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="w-full py-2.5 rounded-xl bg-sky-50 hover:bg-[#0284c7] text-[#0369a1] hover:text-white text-xs font-semibold transition cursor-pointer"
              >
                Kiểm tra CV & Ứng tuyển →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-3xl p-6 sm:p-8 border bg-white border-sky-100 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold mb-6 text-slate-900">Quy trình tiếp nhận & đánh giá CV bằng AI</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: "01", title: "Tải CV đa định dạng", desc: "Hỗ trợ PDF, DOCX, TXT và ảnh chụp CV (.png, .jpg) qua Vision AI." },
              { step: "02", title: "Ẩn PII & Phân loại", desc: "Che Email/SĐT tránh thiên lệch và nhận diện đúng nhóm ngành." },
              { step: "03", title: "Chấm điểm 3 tầng", desc: "Tổng hợp Sentence-BERT, độ phủ kỹ năng và từ khóa TF-IDF." },
              { step: "04", title: "Phản hồi & Kết nối HR", desc: "Gợi ý sửa CV tức thì cho ứng viên và xếp hạng cho bộ phận HR." },
            ].map((s) => (
              <div key={s.step} className="p-4 rounded-2xl bg-[#f4f8ff] border border-sky-100/70">
                <span className="text-xs font-extrabold text-[#0284c7]">{s.step}</span>
                <h3 className="font-bold text-sm mt-1 text-slate-900">{s.title}</h3>
                <p className="text-xs mt-1 leading-relaxed text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive FAQ + Support CTA */}
      <section id="faq" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-2.5">
            <h2 className="text-2xl font-bold mb-3 text-slate-900">Câu hỏi & Hỗ trợ ứng viên</h2>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl border overflow-hidden bg-white border-sky-100">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 font-semibold text-sm cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-slate-400 text-base shrink-0">{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 text-xs sm:text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="md:col-span-5 rounded-3xl p-7 bg-gradient-to-br from-[#0284c7] to-[#1d4ed8] text-white shadow-xl">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold mb-2">
              HỖ TRỢ TRỰC TIẾP
            </span>
            <h3 className="text-2xl font-bold">Sẵn sàng ứng tuyển ngay?</h3>
            <p className="text-sm text-sky-100 mt-2">
              Đăng nhập hoặc tạo tài khoản để tải CV lên chấm điểm ATS, hoặc liên hệ trực tiếp bộ phận tuyển dụng nếu cần giải đáp.
            </p>
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="px-5 py-2.5 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 transition cursor-pointer"
              >
                Đăng nhập ngay
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm transition cursor-pointer"
              >
                Đăng ký ứng tuyển
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact UX-focused KCV Footer */}
      <footer id="footer" className="scroll-mt-20 bg-[#0b0f0e] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
            {/* Brand & Value Prop */}
            <div className="lg:col-span-5 space-y-3.5">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex items-center px-3 py-1.5 rounded-xl bg-white cursor-pointer"
                aria-label="KCV - Lên đầu trang"
              >
                <img src={kcvLogo} alt="KCV Logo" className="h-7 w-auto object-contain" />
              </button>
              <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
                Nền tảng sàng lọc &amp; chấm điểm CV bằng AI chuẩn ATS, hỗ trợ đọc PDF/ảnh scan và tự động bảo mật PII.
              </p>
            </div>

            {/* Điều hướng nhanh */}
            <div className="lg:col-span-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                Khám phá
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => scrollToSection("positions")} className="text-slate-400 hover:text-[#22b559] transition cursor-pointer">
                    Vị trí tuyển dụng
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection("workflow")} className="text-slate-400 hover:text-[#22b559] transition cursor-pointer">
                    Quy trình AI
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection("faq")} className="text-slate-400 hover:text-[#22b559] transition cursor-pointer">
                    Hỗ trợ &amp; FAQ
                  </button>
                </li>
              </ul>
            </div>

            {/* Tài khoản */}
            <div className="lg:col-span-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                Bắt đầu
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => onOpenAuth("login")} className="text-slate-400 hover:text-[#22b559] transition cursor-pointer">
                    Đăng nhập
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenAuth("register")} className="text-slate-400 hover:text-[#22b559] transition cursor-pointer">
                    Đăng ký ứng tuyển
                  </button>
                </li>
              </ul>
            </div>

            {/* Liên hệ hỗ trợ */}
            <div className="lg:col-span-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                Liên hệ hỗ trợ
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="tel:0943871327" className="text-slate-300 hover:text-[#22b559] transition font-medium">
                    Hotline: 0943 871 327
                  </a>
                </li>
                <li>
                  <a href="mailto:hello@reallygreatsite.com" className="text-slate-400 hover:text-[#22b559] transition break-all">
                    hello@reallygreatsite.com
                  </a>
                </li>
                <li className="text-xs text-slate-500 pt-0.5">
                  TP. Hồ Chí Minh · Thứ 2 – Thứ 6 (08:30 – 17:30)
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/10 mt-8 pt-6 text-xs text-slate-500">
            <p>© 2026 KCV · AI CV Screener</p>
          </div>
        </div>
      </footer>

      <ChatWidget audience="client" />
    </div>
  );
}
