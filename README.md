# 🎯 Personal Planner: Hệ thống Quản lý Tài chính & Công việc

> **Đồ án thiết kế Hệ thống thông tin**  
> Được thiết kế và mở rộng thành ứng dụng Web quản lý tài chính cá nhân chuẩn Production, tích hợp kiến trúc **Tối ưu hóa hiệu năng đa tầng (Multi-tier Optimization)** và **Distributed Caching**.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-brightgreen)](https://personal-planner-kkac.onrender.com/)
[![Python](https://img.shields.io/badge/Python-3.10-blue)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-Web%20Framework-lightgrey)](https://flask.palletsprojects.com/)
[![Turso](https://img.shields.io/badge/Turso-LibSQL-black)](https://turso.tech/)
[![Redis](https://img.shields.io/badge/Redis-Cloud%20Caching-red)](https://upstash.com/)
[![Brevo](https://img.shields.io/badge/Brevo-Email%20API-blue)](https://brevo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB)](https://react.dev/)

---

## 📑 THÔNG TIN DỰ ÁN & HƯỚNG DẪN ĐỐI CHIẾU

### 1. Nhận diện

* **Tên dự án:** Personal Planner - Hệ thống quản lý tài chính và công việc cá nhân.
* **Mục tiêu:** Giải quyết triệt để các bài toán về xử lý dữ liệu lớn, tối ưu hóa tài nguyên máy chủ (RAM/CPU) và mang lại trải nghiệm mượt mà như SPA.

### 2. Môi trường

* **Ngôn ngữ:** Python 3.10+
* **Thư viện sử dụng:** `Flask==2.3.3` (Web Server), `Flask-SQLAlchemy` (ORM), `Flask-Caching` & `redis` (Distributed Caching), `Flask-Compress` (Nén Gzip/Brotli), `APScheduler` (Cronjobs), `sib-api-v3-sdk` (Gửi mail qua Brevo API), `python-dotenv` (Quản lý biến môi trường).
* **Lệnh cài đặt:** `pip install -r requirements.txt`

### 3. Lệnh

* **Khởi tạo Database (Local):**
  `flask db upgrade`
* **Chạy Server Development:**
  `python run.py`
* **Chạy Production (Gunicorn):**
  `gunicorn -c gunicorn.conf.py run:app`
* **Build giao diện React:**
  `cd frontend && pnpm install && pnpm build`
* **Chạy nhiều bản app sau bộ cân bằng tải (Docker):**
  `docker compose up -d --build`
* **Chạy test backend:**
  `pip install pytest && python -m pytest tests`

### 4. Quy ước

* **Input (Giao dịch):** Số tiền (VND), Ngày, Danh mục (7 loại), Ví (tùy chọn). Hệ thống tự động parse tiền tệ (VD: `10.000.000` -> `10000000`).
* **Input (Ngân sách):** Tháng, Năm, Danh mục, Số tiền. Hỗ trợ Upsert (Thêm mới hoặc Cập nhật).
* **Input (Công việc):** Tên, Mô tả, Hạn chót, Trạng thái, Tiến độ, **Mức độ Quan trọng (Ma trận)**.
* **Xử lý lỗi:** Validator của WTForms kiểm tra chặt chẽ, hiển thị thông báo lỗi màu đỏ nếu số tiền âm, sai định dạng ngày, hoặc vượt quá giới hạn.

### 5. Minh chứng

* **Giao diện:** Hỗ trợ Dark/Light mode, biểu đồ ngân sách và dự báo, phân loại công việc trực quan bằng Ma trận Eisenhower.
* **Mã nguồn:** Được tổ chức theo mô hình App Factory, Blueprints rõ ràng, giao diện React tách riêng trong `frontend/`.

---

## 📖 Giới thiệu

**Personal Planner** là một hệ sinh thái Full-stack được thiết kế để chạy cực nhẹ trên môi trường Cloud giới hạn (Render Free Tier - 512MB RAM). Điểm nhấn của dự án là việc ứng dụng **Thuật toán Thống kê (Statistical Forecasting)** và **Tối ưu hóa SQL (SQL Aggregation)** để thay thế cho các mô hình AI cồng kềnh.

Ứng dụng không chỉ dừng lại ở mức CRUD cơ bản mà giải quyết triệt để các bài toán về dự báo chi tiêu, phân bổ ngân sách thông minh, và quản lý công việc (tích hợp Ma trận Eisenhower), mang lại trải nghiệm mượt mà như ứng dụng Single Page Application (SPA).

---

## 🚀 Tính năng nổi bật

### 1. Kiến trúc Phân tán & Tối ưu hóa (System Architecture)

* **Turso (LibSQL) Database:** Sử dụng Turso Cloud Database cho Production, đảm bảo đồng bộ dữ liệu và chống mất mát khi server restart.
* **Upstash Redis:** Ghi nhớ email cảnh báo đã gửi trong ngày. Tự động Fallback sang `SimpleCache` nếu mất kết nối Redis.
* **Nén Phản Hồi (Gzip/Brotli):** Tích hợp `Flask-Compress` giúp tiết kiệm 80% băng thông.
* **SQL Aggregation:** Sử dụng `func.sum()`, `group_by()` để DB tính toán, giảm tải RAM server.
* **Brevo Email API:** Chuyển đổi từ giao thức SMTP sang Brevo API (giao thức HTTPS - Port 443). Giải pháp này giúp vượt qua rào cản chặn cổng SMTP (25, 465, 587) của các Cloud Provider như Render Free Tier, đảm bảo tính năng gửi email (Liên hệ, Quên mật khẩu, Cảnh báo) hoạt động ổn định 100%.

### 2. Tối ưu hóa Thuật toán (Không dùng AI)

* **Weekday Moving Average:** Dự báo chi tiêu 7 ngày tới theo mức chi trung bình của từng thứ trong 4 tuần gần nhất.
* **Dynamic Budget Allocation:** Phân bổ ngân sách dựa trên Lịch sử chi tiêu + Trọng số ưu tiên.
* **Làm tròn 10k VNĐ:** Tự động làm tròn số tiền phân bổ và bù trừ sai số vào danh mục "Khác".
* **Ma trận Eisenhower (Eisenhower Matrix):** Tự động phân loại và sắp xếp công việc dựa trên 2 trục: **Quan trọng** (Cột mốc/Milestone) và **Khẩn cấp** (Hạn chót <= 3 ngày). Giao diện tự động gắn nhãn (Làm ngay, Lên lịch, Nhanh gọn, Bình thường) giúp người dùng tối ưu hóa thời gian.

### 3. Giao diện

* **React SPA** (Vite, React Router). Flask phục vụ bản build trong `app/static/dist` và trả JSON ở `/api`.
* **Hệ thiết kế:** theo [DESIGN.md](DESIGN.md) (Mercury, từ [awesome-design-md](https://github.com/VoltAgent/awesome-design-md)).
* **Hai ngôn ngữ:** tiếng Việt (mặc định) và tiếng Anh, đổi bằng nút trên thanh điều hướng, lưu trong cookie `lang`. Chữ tiếng Việt trong code là khóa; bản dịch nằm ở `frontend/src/en.js` (giao diện) và `app/i18n.py` (API, email). Thiếu bản dịch thì test báo lỗi.
* **Biểu đồ:** bullet chart cho chi tiêu so với hạn mức; biểu đồ cột cho chi tiêu 14 ngày và dự báo 7 ngày.
* **Import CSV:** nhận diện bảng mã và dấu phân cách, báo rõ dòng nào bị bỏ qua và lý do.

---

## 🛠️ Công nghệ sử dụng

| Thành phần | Công nghệ |
| ------------ | ----------- |
| **Backend** | Python 3.10+, Flask 2.3.3, SQLAlchemy |
| **Caching** | Redis (Upstash Cloud), Flask-Caching |
| **Frontend** | React 19, React Router, Recharts, Vite |
| **Database** | SQLite (Local), Turso LibSQL (Production) |
| **Scheduler** | APScheduler (Cronjobs gửi mail cảnh báo) |
| **Email API** | Brevo (sib-api-v3-sdk) |
| **Deployment** | Gunicorn (gthread), Render |

---

## 📂 Cấu trúc thư mục

```text
personal_planner/
├── app/
│   ├── routes/             # API JSON: auth, transactions, wallet, budgets, tasks, api (dashboard); main phục vụ SPA
│   ├── services/           # Thuật toán chia ngân sách
│   ├── static/dist/        # Bản build React (commit kèm để Render không cần Node)
│   ├── utils/              # Hàm dùng chung cho API (đọc tiền, form JSON, kiểm tra quyền sở hữu)
│   ├── forms.py            # WTForms validation
│   ├── models.py           # SQLAlchemy models
│   └── scheduler.py        # Email nhắc hạn và cảnh báo ngân sách
├── deploy/nginx.conf       # Cân bằng tải và giới hạn truy cập (dùng với compose.yaml)
├── frontend/src/           # Mã nguồn React
├── tests/                  # Test API
├── migrations/             # Alembic
└── DESIGN.md               # Quy chuẩn giao diện
```

---

## ⚙️ Hướng dẫn cài đặt & Chạy

### Bước 1: Khởi tạo môi trường (Khuyên dùng Miniconda)

```bash
conda env create -f environment.yml
conda activate personal_planner
pip install -r requirements.txt
```

### Bước 2: Build giao diện (chỉ cần khi sửa code trong `frontend/`)

```bash
cd frontend
pnpm install
pnpm build   # ghi ra app/static/dist, nhớ commit kèm
```

Khi phát triển: chạy `python run.py` và `pnpm dev` song song, mở địa chỉ Vite in ra.

### Bước 3: Cấu hình biến môi trường

Tạo file `.env` ở thư mục gốc với nội dung:

```env
SECRET_KEY=chuoi-bi-mat-cua-ban
# Bỏ trống TURSO_DATABASE_URL và TURSO_AUTH_TOKEN để dùng SQLite Local

# Cấu hình gửi mail qua Brevo API (Thay thế hoàn toàn SMTP)
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
MAIL_DEFAULT_SENDER=email-cua-ban@gmail.com
MAIL_DEFAULT_SENDER_NAME=Personal Planner
```

### Bước 4: Khởi tạo Database & Chạy chương trình

```bash
flask db upgrade
python run.py
```

Truy cập giao diện tại: **<http://127.0.0.1:5000>**

---

## 🌐 API

Mọi API trả JSON. Request thay đổi dữ liệu cần header `X-CSRFToken` lấy từ `GET /api/me`. Lỗi có dạng `{"error": "...", "errors": {"ten_truong": "..."}}`.

| Nhóm | Endpoint |
| --- | --- |
| Tài khoản | `GET /api/me`, `POST /api/login`, `register`, `logout`, `demo`, `forgot-password`, `reset-password/<token>`, `change-password` |
| Tổng quan | `GET /api/dashboard-stats?month=&year=`, `POST /api/financial-plan` |
| Giao dịch | `GET/POST /api/transactions`, `GET/PUT/DELETE /api/transactions/<id>`, `POST /api/transactions/import`, `POST /api/transactions/assign-wallet`, `GET /api/transactions/template` |
| Ví | `GET/POST /api/wallets`, `PUT/DELETE /api/wallets/<id>`, `POST /api/wallets/<id>/hide`, `restore` |
| Ngân sách | `GET/POST /api/budgets`, `DELETE /api/budgets/<id>` |
| Công việc | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/<id>`, `POST /api/tasks/<id>/progress` |
| Khác | `POST /api/contact` |

---

## ⚖️ Cân bằng tải & chống tấn công

```bash
# Cần SECRET_KEY trong .env. Mở http://localhost:8080
docker compose up -d --build
APP_REPLICAS=5 docker compose up -d   # tăng số bản app
```

nginx chia request cho bản app đang ít việc nhất và bỏ qua bản bị chết. Redis giữ bộ đếm chung, nên giới hạn số lần thử và việc gửi email không bị nhân lên theo số bản app. Khi mở ra Internet cần thêm HTTPS ở phía trước.

| Nguy cơ | Cách xử lý |
| --- | --- |
| Dò mật khẩu | 10 lần/15 phút cho mỗi email và IP, 50 lần/15 phút cho mỗi IP |
| Spam form | Đăng ký và dùng thử 30 lần/giờ, liên hệ 5 lần/giờ, quên mật khẩu 3 lần/giờ cho mỗi email |
| Gọi API dồn dập | App: 600 lần/phút cho mỗi IP. nginx: 20 lần/giây, 50 kết nối cho mỗi IP, ngắt client gửi nhỏ giọt |
| SQL injection | Mọi truy vấn đi qua SQLAlchemy với tham số tách riêng; có test thử tấn công |

Các lớp trên chặn được lạm dụng từ một số ít IP. DDoS phân tán băng thông lớn phải chặn ở tầng mạng (Render/Cloudflare), không chặn được trong mã nguồn.

---

## ⚠️ Giới hạn & Lưu ý kỹ thuật

* **Render Free chỉ chạy một bản app:** `compose.yaml` dành cho máy chủ riêng. Trên Render, muốn chạy nhiều bản phải nâng gói trả phí rồi tăng số instance; Render tự chia tải. Khi đó cần có `REDIS_URL`.

* **Render Free Tier (512MB RAM):** Render sẽ tự động "ngủ đông" (Spin down) nếu không có truy cập trong 15 phút. Sử dụng **UptimeRobot** để ping giữ web luôn "thức".
* **Lỗi build `libsql` trên Windows:** Gói `sqlalchemy-libsql` không hỗ trợ compile trên Windows. File `requirements.txt` đã cấu hình tự động bỏ qua gói này trên Windows.
* **Xử lý Timezone:** Lưu trữ UTC dưới DB, nhưng mọi tính toán trong Scheduler ép sang giờ Việt Nam (`Asia/Ho_Chi_Minh`) để tránh lệch 7 giờ.
* **Bản build React:** Render chỉ cài Python, nên phải chạy `pnpm build` và commit `app/static/dist` sau mỗi lần sửa giao diện.
* **Lưu ý về Brevo API trên Render:** Do Render chặn cổng SMTP, hệ thống bắt buộc phải dùng Brevo API. Nếu gặp lỗi `401 Unauthorized`, bạn cần vào phần **Settings > Security > Authorized IPs** trên Brevo và tắt tính năng chặn IP đối với API Key (Deactivate for API keys) vì IP của Render thay đổi liên tục.

---

## 🚢 Triển khai Online (Live Demo)

👉 **<https://personal-planner-kkac.onrender.com/>**

---

## 📝 License

Dự án phục vụ mục đích học tập và phát triển cá nhân.
