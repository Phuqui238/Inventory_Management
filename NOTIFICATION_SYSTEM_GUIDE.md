# Hệ Thống Thông Báo - Hướng Dẫn Sử Dụng

## 1. Cài Đặt Database

### Nếu database chưa tồn tại:
```bash
cd D:\Vu.dev\DACN
mysql -u root -p123456 < setup_database.sql
```

### Nếu database đã tồn tại (thêm bảng notifications):
```bash
mysql -u root -p123456 inventory_db < migration_add_notifications.sql
```

## 2. Xác Nhận Database

Chạy lệnh để kiểm tra bảng notifications:
```sql
USE inventory_db;
DESCRIBE notifications;
```

Kết quả mong đợi:
```
Field        | Type        | Key | Extra
id           | int         | PRI | auto_increment
user_id      | int         | MUL |
title        | varchar(150)|     |
message      | text        |     |
type         | varchar(20) | MUL |
reference_id | varchar(100)|     |
is_read      | tinyint(1)  |     |
created_at   | timestamp   | MUL |
updated_at   | timestamp   |     |
```

## 3. Tính Năng Thông Báo

### Nút Chuông (Bell Icon)
- Vị trí: Góc phải header
- Hiển thị số badge với số lượng thông báo chưa đọc (tối đa 9+)
- Click để mở dropdown

### Dropdown Thông Báo
- **Header**: Tiêu đề "Thông báo" + số lượng chưa đọc
- **Nội dung**: Danh sách thông báo (tối đa 50)
  - Hiển thị theo thứ tự mới nhất trước
  - Màu background khác nhau tùy loại (AUDIT=xanh, TRANSFER=xanh nhạt, LOW_STOCK=vàng, etc)
  - Icon tương ứng với loại thông báo
  - Thời gian tương đối (e.g., "5m ago", "2h ago")
  
- **Hành động**:
  - Click thông báo để đánh dấu đã đọc
  - Nút X để xóa từng thông báo
  - "Đánh dấu tất cả đã đọc" - Mark all as read
  - "Xóa tất cả" - Delete all notifications

- **Trạng thái chống**:
  - "Không có thông báo nào" - Empty state
  - Đang tải... - Loading state

### Click bên ngoài
- Dropdown tự động đóng khi click bên ngoài

## 4. Loại Thông Báo & Khi Nào Được Tạo

| Loại | Kích Hoạt | Icon | Màu |
|------|-----------|------|-----|
| **AUDIT** | Kiểm kê hoàn thành | check_circle | Xanh lá |
| **TRANSFER** | Tạo phiếu chuyển kho cũ | compare_arrows | Xanh dương |
| **TRANSFER_ORDER** | Tạo đơn vận chuyển mới | local_shipping | Indigo |
| **LOW_STOCK** | Sản phẩm hết hàng | warning | Vàng |
| **INBOUND** | Tạo phiếu nhập hàng (IN) | file_download | Xanh nhạt |
| **OUTBOUND** | Tạo phiếu xuất hàng (OUT) | file_upload | Cam |
| **ADJUSTMENT** | Điều chỉnh tồn kho | edit | Tím |
| **PRODUCT_CREATED** | Thêm sản phẩm mới | add_circle | Lục |
| **SYSTEM** | Thông báo hệ thống | info | Xám |

## 5. API Endpoints

### Lấy thông báo của user
```
GET /api/notifications?user_id=3
Response: Array of notifications
```

### Lấy số lượng chưa đọc
```
GET /api/notifications/unread-count?user_id=3
Response: { count: 5 }
```

### Đánh dấu đã đọc
```
PATCH /api/notifications/123/read
```

### Xóa thông báo
```s
DELETE /api/notifications/123
```

### Đánh dấu tất cả đã đọc
```
PATCH /api/notifications/mark-all-read?user_id=3
```

### Xóa tất cả
```
DELETE /api/notifications/clear-all?user_id=3
```

### Tạo thông báo (admin)
```
POST /api/notifications
Body: {
  user_id: 3,
  title: "Tiêu đề",
  message: "Nội dung",
  type: "SYSTEM",
  reference_id: "REF_123"
}
```

## 6. Cách Hoạt Động

### Luồng Tự Động - Giao dịch
1. User tạo giao dịch (AUDIT, IN, OUT, ADJUST, TRANSFER, etc)
2. Backend xử lý transaction
3. Tạo notification record trong DB
4. Frontend gọi API để lấy unread count (mỗi 30 giây)
5. Badge cập nhật với số lượng mới
6. User click thông báo để xem dropdown
7. Dropdown fetch tất cả notifications từ API
8. User có thể mark as read, delete, etc

### Luồng Tự Động - Sản phẩm
1. User thêm sản phẩm mới (POST /api/products)
2. Backend tạo sản phẩm
3. Tự động tạo notification: "Sản phẩm mới được thêm"
4. Thông báo được gửi cho user tạo nó (hoặc broadcast nếu không có user_id)
5. Frontend refresh unread count sau 30 giây
6. User thấy badge notification mới

### Luồng Tự Động - Đơn Vận Chuyển
1. User tạo đơn vận chuyển (POST /api/transfers)
2. Backend tạo transfer record
3. Tự động tạo notification: "Đơn vận chuyển mới"
4. Thông báo ghi rõ từ kho nào → tới kho nào
5. Thông báo được gửi cho user tạo nó (hoặc broadcast)
6. Frontend refresh unread count
7. User thấy badge notification mới

### Frontend Code
```javascript
// TopHeader.jsx - Refresh unread count mỗi 30 giây
useEffect(() => {
  if (userId) {
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }
}, [userId]);

// Click bell button
onClick={toggleNotification}
```

## 7. Đổi User ID

Hiện tại trong `TopHeader.jsx` hardcode user_id = 3:
```javascript
const [userId] = useState(3);
```

Thay đổi bằng cách lấy từ AuthContext:
```javascript
import { useAuth } from '../../contexts/AuthContext';

const { user } = useAuth();
const [userId] = useState(user?.id);
```

## 8. Cách Gửi User ID Khi Tạo Sản Phẩm/Đơn Vận Chuyển

### Thêm Sản Phẩm
```javascript
// Frontend - ProductForm.jsx hoặc tương tự
const handleCreateProduct = async (productData) => {
  const payload = {
    ...productData,
    user_id: currentUserId  // Thêm user_id vào payload
  };
  
  const response = await fetch('http://localhost:5000/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
};
```

### Tạo Đơn Vận Chuyển
```javascript
// Frontend - TransferForm.jsx hoặc tương tự
const handleCreateTransfer = async (transferData) => {
  const payload = {
    ...transferData,
    created_by: currentUserId  // Thêm created_by vào payload
  };
  
  const response = await fetch('http://localhost:5000/api/transfers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
};
```

## 9. Troubleshooting

### Không thấy notifications table
```sql
SHOW TABLES;
```
Nếu không có `notifications`, chạy migration:
```bash
mysql -u root -p123456 inventory_db < migration_add_notifications.sql
```

### Badge không cập nhật
- Kiểm tra console log trong DevTools
- Kiểm tra `/api/notifications/unread-count?user_id=3` trong Network tab
- Verify user_id đúng

### Thông báo không tạo khi transaction
- Kiểm tra `notificationHelper.js` được import trong các route files
- Kiểm tra user_id được gửi trong request body
- Xem backend logs trong terminal

## 10. Real-Time Notifications (Future)

Hiện tại mỗi 30 giây refresh. Để có real-time:
- Sử dụng WebSocket (Socket.IO)
- Hoặc Server-Sent Events (SSE)
- Push từ backend khi có transaction mới

## 11. API Mở Rộng

### Tạo thông báo tùy chỉnh (Admin)
```bash
POST /api/notifications
Content-Type: application/json

{
  "user_id": 3,
  "title": "Cảnh báo",
  "message": "Nội dung cảnh báo",
  "type": "SYSTEM",
  "reference_id": "REF_12345"
}
```

### Lấy thông báo của user
```bash
GET /api/notifications?user_id=3
```

### Lấy số chưa đọc
```bash
GET /api/notifications/unread-count?user_id=3
```

### Đánh dấu một thông báo đã đọc
```bash
PATCH /api/notifications/123/read
```

### Đánh dấu tất cả đã đọc
```bash
PATCH /api/notifications/mark-all-read?user_id=3
```

### Xóa một thông báo
```bash
DELETE /api/notifications/123
```

### Xóa tất cả thông báo
```bash
DELETE /api/notifications/clear-all?user_id=3
```
