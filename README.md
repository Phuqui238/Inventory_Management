# Hệ Thống Quản Lý Kho Hàng (Inventory Management System)

Đồ án chuyên ngành: Xây dựng ứng dụng web quản lý kho hàng hỗ trợ theo dõi tồn kho, nhập/xuất kho, điều chuyển hàng hóa, kiểm kê, báo cáo và thông báo.

---

## 👥 Phân công vai trò & Nhiệm vụ cá nhân

### Vai trò của tôi trong nhóm
- **Quản lý & Phân công công việc:** Lập kế hoạch, phân chia module và điều phối nhiệm vụ cho các thành viên trong nhóm.
- **Thiết kế giao diện (UI/UX):** Thiết kế bố cục, màu sắc và trải nghiệm người dùng đồng bộ cho toàn bộ hệ thống bằng Tailwind CSS.
- **Phát triển các màn hình Trang chủ & Giao diện chính:** Xây dựng các màn hình giao diện người dùng (đặc biệt là `DashboardScreen` và các màn hình điều hướng chính).
- **Kết nối API (API Integration):** Tích hợp Axios để kết nối Frontend với các RESTful API từ Backend (`inventory-backend`), xử lý dữ liệu và trạng thái hiển thị.

---

## 🛠️ Công nghệ sử dụng

### Frontend (`Frontend/`)
- **Framework:** React 19 (`react`, `react-dom`)
- **Build Tool:** Vite 8
- **Routing:** React Router DOM v7
- **Styling:** Tailwind CSS v3, PostCSS, Autoprefixer
- **HTTP Client:** Axios

### Backend (`inventory-backend/`)
- **Runtime & Framework:** Node.js, Express 5
- **Database:** MySQL (`mysql2`)
- **Middleware & Config:** `cors`, `dotenv`

---

## 📁 Cấu trúc thư mục

```text
DACN/
├── Frontend/                   # Mã nguồn giao diện người dùng (React + Vite)
│   ├── src/
│   │   ├── api/                # Cấu hình gọi API (auditApi.js, notificationApi.js, ...)
│   │   ├── components/         # Các component dùng chung
│   │   ├── contexts/           # React Context quản lý state toàn cục
│   │   └── screens/            # Các màn hình chức năng (Dashboard, Product, InOut, Transfer, Audit, Reports, ...)
│   └── package.json
├── inventory-backend/          # Mã nguồn RESTful API (Express + MySQL)
│   ├── config/                 # Cấu hình kết nối cơ sở dữ liệu
│   ├── controllers/            # Xử lý logic nghiệp vụ
│   ├── routes/                 # Định nghĩa các tuyến đường API
│   ├── utils/                  # Các hàm tiện ích
│   ├── Server.js               # File khởi chạy server chính
│   ├── postman_collection.json # File test API bằng Postman
│   └── package.json
├── setup_database.sql          # Script khởi tạo cơ sở dữ liệu MySQL
├── create_notifications_table.sql
├── migration_*.sql             # Các file migration cập nhật bảng dữ liệu
├── AUDIT_SETUP_GUIDE.md        # Hướng dẫn thiết lập module Kiểm kê
└── NOTIFICATION_SYSTEM_GUIDE.md # Hướng dẫn hệ thống thông báo
```

---

## ✨ Các chức năng chính

- **Đăng nhập & Tài khoản:** `LoginScreen`, `ProfileScreen`, `SettingsScreen`.
- **Trang chủ (Dashboard):** `DashboardScreen` — Tổng quan số liệu kho hàng, biểu đồ và thông báo.
- **Quản lý sản phẩm:** `ProductScreen` — Xem danh sách, thêm, sửa, xóa và theo dõi tồn kho.
- **Nhập / Xuất kho:** `InOutScreen`, `CreateInboundScreen`, `CreateOutboundScreen` — Quản lý phiếu nhập và xuất hàng.
- **Điều chuyển kho:** `TransferScreen`, `CreateTransferScreen` — Luân chuyển hàng hóa giữa các kho.
- **Kiểm kê kho:** `AuditScreen` — Đối chiếu và cập nhật số lượng thực tế.
- **Báo cáo & Thống kê:** `ReportsScreen` — Tổng hợp dữ liệu hoạt động kho.

---

## 🚀 Hướng dẫn cài đặt và chạy dự án

### 1. Thiết lập Cơ sở dữ liệu (MySQL)
1. Mở MySQL Workbench hoặc công cụ quản lý MySQL.
2. Chạy file `setup_database.sql` để tạo database và các bảng dữ liệu ban đầu.
3. Chạy các file migration bổ sung nếu cần (`create_notifications_table.sql`, `migration_add_notifications.sql`, `migration_fix_transactions_type.sql`, `migration_fix_type.sql`).

### 2. Chạy Backend (`inventory-backend`)
```bash
cd inventory-backend
npm install
```
Tạo file `.env` trong thư mục `inventory-backend/` với thông tin kết nối MySQL của bạn (host, user, password, database, port), sau đó khởi chạy server:
```bash
node Server.js
```

### 3. Chạy Frontend (`Frontend`)
Mở một terminal mới:
```bash
cd Frontend
npm install
npm run dev
```
Truy cập ứng dụng tại địa chỉ hiển thị trên terminal (thường là `http://localhost:5173`).
