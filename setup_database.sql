historyplaylistsCREATE DATABASE IF NOT EXISTS inventory_db
USE inventory_db;
CREATE TABLE categories history(
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

-- 2.2 Bảng Nhà cung cấp
CREATE TABLE suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    contact_phone VARCHAR(20),
    email VARCHAR(100)
);

-- 2.3 Bảng Users (Người dùng)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    role ENUM('ADMIN', 'STAFF') NOT NULL DEFAULT 'STAFF',
    status ENUM('ACTIVE', 'INACTIVE') DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2.4 Bảng Sản phẩm (Đã tích hợp image_url trực tiếp)
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    category_id INT,
    supplier_id INT,
    price BIGINT NOT NULL,
    stock_count INT NOT NULL DEFAULT 0,
    min_stock_level INT DEFAULT 10,
    expiry_date DATE NULL,
    image_url VARCHAR(255) NULL DEFAULT 'default-product.png',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

-- 2.5 Bảng Lịch sử giao dịch
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    type ENUM('IN', 'OUT', 'ADJUST') NOT NULL,
    quantity INT NOT NULL,
    reference VARCHAR(100),
    note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 2.6 Bảng Warehouses (Kho hàng)
CREATE TABLE warehouses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(255),
    manager_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (manager_id) REFERENCES users(id)
);

-- 2.7 Bảng Transfers (Phiếu chuyển kho)
CREATE TABLE transfers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transfer_code VARCHAR(50) UNIQUE NOT NULL,
    from_warehouse_id INT NOT NULL,
    to_warehouse_id INT NOT NULL,
    created_by INT NOT NULL,
    status ENUM('PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
    expected_date DATE NULL,
    actual_date DATE NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_warehouse_id) REFERENCES warehouses(id),
    FOREIGN KEY (to_warehouse_id) REFERENCES warehouses(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 2.8 Bảng Transfer Items (Chi tiết chuyển kho)
CREATE TABLE transfer_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transfer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    FOREIGN KEY (transfer_id) REFERENCES transfers(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 2.9 Bảng Audits (Phiếu kiểm kê)
CREATE TABLE audits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    audit_code VARCHAR(50) UNIQUE NOT NULL,
    warehouse_id INT NOT NULL,
    audited_by INT NOT NULL,
    status ENUM('IN_PROGRESS', 'COMPLETED', 'CANCELLED') DEFAULT 'IN_PROGRESS',
    audit_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
    FOREIGN KEY (audited_by) REFERENCES users(id)
);

-- 2.10 Bảng Audit Items (Chi tiết kiểm kê)
CREATE TABLE audit_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    audit_id INT NOT NULL,
    product_id INT NOT NULL,
    expected_qty INT NOT NULL,
    actual_qty INT NOT NULL,
    variance INT NOT NULL,
    FOREIGN KEY (audit_id) REFERENCES audits(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ==========================================
-- 3. CHÈN DỮ LIỆU MẪU (GỘP GỌN & TỐI ƯU)
-- ==========================================

-- Chèn Danh mục
INSERT INTO categories (name, description) VALUES 
('Thiết bị mạng', 'Router, Switch, Cáp mạng, Đầu bấm'),
('Linh kiện PC', 'CPU, RAM, Mainboard, VGA, Nguồn'),
('Phụ kiện', 'Chuột, Bàn phím, Tai nghe, Cáp kết nối'),
('Vật tư tiêu hao', 'Keo tản nhiệt, Pin CMOS, Băng dính');

-- Chèn Nhà cung cấp
INSERT INTO suppliers (name, contact_phone, email) VALUES 
('Công ty CP Thiết bị mạng An Phát', '02839973322', 'contact@anphat.vn'),
('Phong Vũ Công Nghệ', '18006867', 'cskh@phongvu.vn'),
('Nhà phân phối Viễn Sơn', '02838326085', 'info@microstar.com.vn');

-- Chèn Toàn bộ Người dùng (Đã gộp)
INSERT INTO users (username, password_hash, full_name, email, role) VALUES 
('admin_quan', 'hash_muon_thay_thuc_te', 'Trần Văn Quân', 'quan.tran@congty.com', 'ADMIN'),
('staff_hoa', 'hash_muon_thay_thuc_te', 'Nguyễn Thị Hoa', 'hoa.nguyen@congty.com', 'STAFF'),
('admin', '123456', 'Nguyễn Phú Quí', 'qui.np03795@sinhvien.hoasen.edu.vn', 'ADMIN'),
('staff', '456789', 'Anh Vũ', 'vu.anh@congty.com', 'STAFF');

-- Chèn Toàn bộ Sản phẩm (Đã tích hợp link ảnh thật chuẩn xác, không bị lỗi hiển thị)
INSERT INTO products (sku, name, category_id, supplier_id, price, stock_count, min_stock_level, expiry_date, image_url) VALUES 
-- Thiết bị mạng
('NET-CAT6-305', 'Thùng Cáp mạng Dintek CAT6 305m', 1, 1, 2650000, 45, 10, NULL, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=500&auto=format&fit=crop&fm=jpg'),
('NET-RJ45-D', 'Hộp 100 Hạt mạng RJ45 Dintek', 1, 1, 350000, 420, 50, NULL, 'https://www.anphat.vn/images/anphat/products/DINTEK/RJ45_Plug/1501-88027/RJ45_Plug_DINTEK_Cat6_UTP.jpg'),
('NET-WIFI-TPL', 'Router Wifi TP-Link Archer AX73', 1, 2, 2150000, 120, 20, NULL, 'https://cdn.tgdd.vn/Products/Images/4727/273865/wifi-router-chuan-wifi-6-ax5400-tp-link-archer-ax73-den-100822-082519-600x600.jpg'),
-- Linh kiện PC
('PC-CPU-I9', 'CPU Intel Core i9-14900K Box Chính Hãng', 2, 3, 15500000, 12, 5, NULL, 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=500&auto=format&fit=crop&fm=jpg'),
('PC-RAM-16G', 'RAM Corsair Vengeance LPX 16GB DDR4 3200MHz', 2, 2, 950000, 85, 20, NULL, 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&fm=jpg'),
('PC-SSD-1TB', 'Ổ cứng SSD Samsung 980 PRO 1TB M.2 PCIe 4.0', 2, 3, 2350000, 60, 15, NULL, 'https://product.hstatic.net/200000722513/product/ng-980-pro-1tb-m-2-nvme-mz-v8p1t0bw-4_c4ff261dd6374342857f7516ca984e65_aead263e46a047cb99989f3ca4a65117.jpg'),
-- Phụ kiện
('ACC-MOUSE-G', 'Chuột Không Dây Logitech G304 Lightspeed', 3, 2, 850000, 150, 30, NULL, 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500&auto=format&fit=crop&fm=jpg'),
('ACC-HDMI-2M', 'Cáp HDMI 2.0 Ugreen Dài 2m', 3, 1, 180000, 310, 50, NULL, 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&auto=format&fit=crop&fm=jpg'),
-- Vật tư tiêu hao
('MAT-KEO-MX4', 'Keo tản nhiệt Arctic MX-4 4g', 4, 3, 160000, 25, 10, '2026-10-24', 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&auto=format&fit=crop&fm=jpg'),
('MAT-PIN-2032', 'Vỉ 5 Pin CMOS Energizer CR2032 3V', 4, 2, 45000, 180, 50, '2026-11-02', 'https://pinthanhnam.com/wp-content/uploads/2019/02/CR2032-Energizer-vi-5-vien.jpg');

-- Chèn Lịch sử giao dịch
INSERT INTO transactions (product_id, type, quantity, reference, note) VALUES 
(4, 'IN', 20, 'PO-20240501', 'Nhập hàng lô CPU i9 từ Viễn Sơn'),
(2, 'OUT', -50, 'SO-9921', 'Xuất 50 hộp hạt mạng cho dự án tòa nhà A'),
(7, 'OUT', -2, 'SO-9922', 'Xuất bán lẻ chuột Logitech tại quầy'),
(1, 'ADJUST', 2, 'AUDIT-001', 'Kiểm kê kho định kỳ dư 2 thùng cáp mạng'),
(8, 'IN', 100, 'PO-20240502', 'Nhập thêm cáp HDMI Ugreen');

-- Chèn Danh sách Kho hàng
INSERT INTO warehouses (code, name, location, manager_id) VALUES 
('WH-HCM01', 'Kho Trung Tâm Quận 1', '123 Lê Lợi, Q1, TP.HCM', 1),
('WH-HN01', 'Kho Phân Phối Hà Nội', '45 Cầu Giấy, Hà Nội', 2),
('WH-DN01', 'Kho Trung Chuyển Đà Nẵng', '67 Nguyễn Văn Linh, Đà Nẵng', NULL);

-- Chèn Phiếu chuyển kho
INSERT INTO transfers (transfer_code, from_warehouse_id, to_warehouse_id, created_by, status, expected_date) VALUES 
('TRF-20240503-01', 1, 2, 1, 'COMPLETED', '2024-05-04'),
('TRF-20240505-02', 1, 3, 2, 'IN_TRANSIT', '2024-05-10');

-- Chèn Chi tiết phiếu chuyển kho
INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES 
(1, 1, 5),   
(1, 2, 50),  
(2, 4, 2);   

-- Chèn Phiếu kiểm kê
INSERT INTO audits (audit_code, warehouse_id, audited_by, status, audit_date) VALUES 
('AUD-20240501-HCM', 1, 1, 'COMPLETED', '2024-05-01'),
('AUD-20240506-HN', 2, 2, 'IN_PROGRESS', '2024-05-06');

-- Chèn Chi tiết kiểm kê
INSERT INTO audit_items (audit_id, product_id, expected_qty, actual_qty, variance) VALUES 
(1, 1, 43, 45, 2),    
(1, 7, 150, 149, -1);

SELECT * FROM transactions WHERE type='AUDIT' OR type='AUDIT_DRAFT' ORDER BY created_at DESC;

