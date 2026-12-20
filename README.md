# AI-Powered Resume Screening & CV Optimization System

Hệ thống Web Lọc, Chấm điểm & Xếp hạng CV tự động (đa ngành, hỗ trợ Tiếng Việt & Tiếng Anh) sử dụng **Django + Django Ninja** và **React (Vite + TailwindCSS + Recharts)**.

## Cấu trúc thư mục
- `backend/` — Django + Django Ninja API, SQLite/PostgreSQL, và lõi AI (`apps/screening/ai/`)
- `frontend/` — React + Vite + TailwindCSS (3 màn hình: Ứng viên, HR Dashboard, Benchmark AI)

## Cài đặt & Chạy nhanh

### 1. Backend (Python 3.10+)
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py runserver 8000
```
Xem tài liệu API tại: `http://localhost:8000/api/docs`

### 2. Frontend (Node 20+)
```bash
cd frontend
npm install
npm run dev
```
Truy cập web tại: `http://localhost:5173`

### 3. Huấn luyện & Đánh giá mô hình
```bash
cd backend
python -m apps.screening.ai.train_classifier
python -m apps.screening.ai.evaluate
pytest
```
