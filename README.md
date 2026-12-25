# KCV — AI Resume Screening & CV Optimization System

Hệ thống **Lọc, Chấm điểm & Xếp hạng CV thông minh** (đa ngành, hỗ trợ Tiếng Việt & Tiếng Anh), tích hợp **Sentence-BERT**, **TF-IDF**, **Rule Engine**, **Vision AI (GPU Worker)** và trợ lý chat **KAL**.

---

## Giao diện Demo

### 1. Trang chủ KCV (Client Landing Page)
Giới thiệu nền tảng **Smart Hire. Better Teams.**, các vị trí đang tuyển dụng, quy trình AI và tích hợp trợ lý **KAL** (chế độ tư vấn ứng viên).

![Trang chủ KCV](docs/screenshots/landing.png)

### 2. Đăng nhập & Đăng ký (Liquid Glass UI)
Hỗ trợ đăng nhập / đăng ký tài khoản theo vai trò (**Ứng viên** hoặc **HR**), giao diện kính lỏng kèm nút chuyển nền Sáng / Tối.

![Trang đăng nhập KCV](docs/screenshots/login.png)

### 3. Bảng điều khiển HR — Lọc & Xếp hạng hàng loạt CV
Cho phép HR tải nhiều CV cùng lúc (`.pdf`, `.docx`, `.txt`, `.png`, `.jpg`, `.webp`), tùy chỉnh trọng số **Semantic / Skill / TF-IDF**, chọn model Embedding/LLM, lọc theo điều kiện cứng, xem câu hỏi phỏng vấn gợi ý và xuất báo cáo CSV.

![HR Dashboard - Lọc & Xếp hạng CV](docs/screenshots/hr-dashboard.png)

### 4. Kiểm tra & Tối ưu CV (Hỗ trợ Ứng viên)
Ứng viên tải CV (kể cả ảnh chụp CV hoặc PDF scan) và dán mô tả công việc (JD) để nhận điểm tương thích **ATS**, biểu đồ Radar, **Skill Gap** (kỹ năng đã khớp / còn thiếu) và gợi ý chỉnh sửa cụ thể.

![Kiểm tra & Tối ưu CV](docs/screenshots/candidate-cv.png)

---

## Tính năng chính
- **Chấm điểm ATS 3 tầng:** Kết hợp ngữ nghĩa (`Sentence-BERT`), kỹ năng & kinh nghiệm (`Rule Engine`), và từ khóa (`TF-IDF`).
- **Phân tích ảnh CV & PDF Scan (`gpu_worker/`):** Kết nối máy GPU rời qua `AI_GPU_WORKER_URL` (hỗ trợ VLM / PaddleOCR / EasyOCR) để đọc CV 2 cột, lưu ảnh & JSON phục vụ tự học (`Active Learning`).
- **Ẩn thông tin cá nhân (Blind Screening):** Tự động che Email và Số điện thoại trước khi chấm điểm và lưu huấn luyện.
- **Trợ lý AI KAL (2 chế độ riêng biệt):** Tự động tách quyền `client` (chỉ tư vấn ứng viên, không lộ dữ liệu nội bộ HR) và `admin` (tra cứu kết quả lọc HR, model AI).
- **Lịch sử, Benchmark & Quản lý mô hình:** Xem lại hồ sơ đã quét (CRUD), đánh giá Macro-F1 / Precision@K và retrain bộ phân loại ngành từ DB.

---

## Cấu trúc thư mục
- `backend/` — Django + Django Ninja API, PostgreSQL / SQLite, lõi AI (`apps/screening/ai/`)
- `frontend/` — React + Vite + TailwindCSS + Recharts
- `gpu_worker/` — Service FastAPI (`server.py`, `train_vision.py`) chạy trên máy có GPU rời
- `docker-compose.yml` — Khởi chạy trọn bộ `db` (PostgreSQL 16) + `backend` + `frontend`

---

## Cài đặt & Chạy nhanh với Docker

```bash
docker compose up -d --build
```
- Giao diện Web: `http://localhost:5173`
- API Docs (Swagger): `http://localhost:8000/api/docs`
- Tài khoản HR mẫu (tạo qua `createsuperuser` hoặc đăng ký mới): `admin` / `admin123`

### Chạy GPU Worker trên máy có GPU rời (tùy chọn)
```bash
cd gpu_worker
cp .env.example .env
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001
```
Sau đó đặt `AI_GPU_WORKER_URL=http://<IP_MAY_GPU>:8001` cho container `backend`.

---

## Chạy thủ công (không dùng Docker)

### Backend (Python 3.10+)
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py runserver 8000
```

### Frontend (Node 20+)
```bash
cd frontend
npm install
npm run dev
```

### Huấn luyện & Kiểm thử AI
```bash
cd backend
python -m apps.screening.ai.train_classifier
python -m apps.screening.ai.evaluate
pytest
```
