-- ============================================================
--  INVENTORY MANAGEMENT SYSTEM — Database Setup Script
--  Chạy file này để khởi tạo toàn bộ database trên máy mới
--
--  Yêu cầu: MySQL 8.0+
--  Cách dùng:
--    mysql -u root -p < setup_database.sql
--  hoặc mở trong MySQL Workbench / phpMyAdmin và thực thi
-- ============================================================

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;
SET collation_connection = utf8mb4_0900_ai_ci;

-- Tắt kiểm tra khóa ngoại trong khi tạo bảng
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
--  1. TẠO DATABASE
-- ============================================================
CREATE DATABASE IF NOT EXISTS `inventory_db`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE `inventory_db`;

-- ============================================================
--  2. TẠO CÁC BẢNG
--     Thứ tự: không phụ thuộc → phụ thuộc (theo khóa ngoại)
-- ============================================================

-- 2.1 Danh mục sản phẩm
CREATE TABLE IF NOT EXISTS `categories` (
    `id`          INT           NOT NULL AUTO_INCREMENT,
    `name`        VARCHAR(100)  NOT NULL,
    `description` TEXT,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.2 Nhà cung cấp
CREATE TABLE IF NOT EXISTS `suppliers` (
    `id`            INT          NOT NULL AUTO_INCREMENT,
    `name`          VARCHAR(150) NOT NULL,
    `contact_phone` VARCHAR(20)  DEFAULT NULL,
    `email`         VARCHAR(100) DEFAULT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.3 Người dùng
--   password_hash: hiện đang lưu plain text (demo)
--   → Khi deploy thực tế cần hash bằng bcrypt
CREATE TABLE IF NOT EXISTS `users` (
    `id`            INT                        NOT NULL AUTO_INCREMENT,
    `username`      VARCHAR(50)                NOT NULL,
    `password_hash` VARCHAR(255)               NOT NULL,
    `full_name`     VARCHAR(100)               NOT NULL,
    `email`         VARCHAR(100)               DEFAULT NULL,
    `role`          ENUM('ADMIN','STAFF')      NOT NULL DEFAULT 'STAFF',
    `status`        ENUM('ACTIVE','INACTIVE')  DEFAULT 'ACTIVE',
    `created_at`    TIMESTAMP                  DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_username` (`username`),
    UNIQUE KEY `uq_email`    (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.4 Kho hàng
CREATE TABLE IF NOT EXISTS `warehouses` (
    `id`         INT                        NOT NULL AUTO_INCREMENT,
    `code`       VARCHAR(50)                NOT NULL,
    `name`       VARCHAR(150)               NOT NULL,
    `location`   VARCHAR(255)               DEFAULT NULL,
    `manager_id` INT                        DEFAULT NULL,
    `created_at` TIMESTAMP                  DEFAULT CURRENT_TIMESTAMP,
    `status`     ENUM('ACTIVE','INACTIVE')  DEFAULT 'ACTIVE',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_code` (`code`),
    KEY `fk_wh_manager` (`manager_id`),
    CONSTRAINT `warehouses_ibfk_1`
        FOREIGN KEY (`manager_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.5 Sản phẩm
CREATE TABLE IF NOT EXISTS `products` (
    `id`             INT           NOT NULL AUTO_INCREMENT,
    `sku`            VARCHAR(50)   NOT NULL,
    `name`           VARCHAR(255)  NOT NULL,
    `category_id`    INT           DEFAULT NULL,
    `supplier_id`    INT           DEFAULT NULL,
    `price`          BIGINT        NOT NULL,
    `stock_count`    INT           NOT NULL DEFAULT 0,
    `min_stock_level`INT           DEFAULT 10,
    `expiry_date`    DATE          DEFAULT NULL,
    `image_url`      VARCHAR(255)  DEFAULT 'default-product.png',
    `created_at`     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_sku` (`sku`),
    KEY `fk_prod_cat` (`category_id`),
    KEY `fk_prod_sup` (`supplier_id`),
    CONSTRAINT `products_ibfk_1`
        FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`),
    CONSTRAINT `products_ibfk_2`
        FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`  (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.6 Giao dịch nhập/xuất/điều chỉnh
--   type: 'IN' nhập | 'OUT' xuất | 'ADJUST' điều chỉnh kiểm kê | 'AUDIT' bản ghi kiểm kê
--   source_name: tên nhà cung cấp / khách hàng (ghi tự do)
CREATE TABLE IF NOT EXISTS `transactions` (
    `id`          INT           NOT NULL AUTO_INCREMENT,
    `product_id`  INT           NOT NULL,
    `type`        VARCHAR(20)   NOT NULL,
    `quantity`    INT           NOT NULL,
    `reference`   VARCHAR(100)  DEFAULT NULL,
    `note`        TEXT          DEFAULT NULL,
    `created_at`  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    `warehouse_id`INT           DEFAULT 1,
    `source_name` VARCHAR(255)  DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `fk_tx_product` (`product_id`),
    CONSTRAINT `transactions_ibfk_1`
        FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.7 Phiếu điều chuyển kho
CREATE TABLE IF NOT EXISTS `transfers` (
    `id`                INT                                             NOT NULL AUTO_INCREMENT,
    `transfer_code`     VARCHAR(50)                                     NOT NULL,
    `from_warehouse_id` INT                                             NOT NULL,
    `to_warehouse_id`   INT                                             NOT NULL,
    `created_by`        INT                                             NOT NULL,
    `status`            ENUM('PENDING','IN_TRANSIT','COMPLETED','CANCELLED') DEFAULT 'PENDING',
    `expected_date`     DATE          DEFAULT NULL,
    `actual_date`       DATE          DEFAULT NULL,
    `notes`             TEXT          DEFAULT NULL,
    `created_at`        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_transfer_code` (`transfer_code`),
    KEY `fk_tf_from` (`from_warehouse_id`),
    KEY `fk_tf_to`   (`to_warehouse_id`),
    KEY `fk_tf_user` (`created_by`),
    CONSTRAINT `transfers_ibfk_1`
        FOREIGN KEY (`from_warehouse_id`) REFERENCES `warehouses` (`id`),
    CONSTRAINT `transfers_ibfk_2`
        FOREIGN KEY (`to_warehouse_id`)   REFERENCES `warehouses` (`id`),
    CONSTRAINT `transfers_ibfk_3`
        FOREIGN KEY (`created_by`)        REFERENCES `users`      (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.8 Chi tiết phiếu điều chuyển
CREATE TABLE IF NOT EXISTS `transfer_items` (
    `id`          INT NOT NULL AUTO_INCREMENT,
    `transfer_id` INT NOT NULL,
    `product_id`  INT NOT NULL,
    `quantity`    INT NOT NULL,
    PRIMARY KEY (`id`),
    KEY `fk_ti_transfer` (`transfer_id`),
    KEY `fk_ti_product`  (`product_id`),
    CONSTRAINT `transfer_items_ibfk_1`
        FOREIGN KEY (`transfer_id`) REFERENCES `transfers` (`id`) ON DELETE CASCADE,
    CONSTRAINT `transfer_items_ibfk_2`
        FOREIGN KEY (`product_id`)  REFERENCES `products`  (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.9 Phiếu kiểm kê
CREATE TABLE IF NOT EXISTS `audits` (
    `id`          INT                                      NOT NULL AUTO_INCREMENT,
    `audit_code`  VARCHAR(50)                              NOT NULL,
    `warehouse_id`INT                                      NOT NULL,
    `audited_by`  INT                                      NOT NULL,
    `status`      ENUM('IN_PROGRESS','COMPLETED','CANCELLED') DEFAULT 'IN_PROGRESS',
    `audit_date`  DATE        NOT NULL,
    `notes`       TEXT        DEFAULT NULL,
    `created_at`  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_audit_code` (`audit_code`),
    KEY `fk_aud_wh`   (`warehouse_id`),
    KEY `fk_aud_user` (`audited_by`),
    CONSTRAINT `audits_ibfk_1`
        FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`),
    CONSTRAINT `audits_ibfk_2`
        FOREIGN KEY (`audited_by`)   REFERENCES `users`      (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.10 Chi tiết kiểm kê
CREATE TABLE IF NOT EXISTS `audit_items` (
    `id`           INT NOT NULL AUTO_INCREMENT,
    `audit_id`     INT NOT NULL,
    `product_id`   INT NOT NULL,
    `expected_qty` INT NOT NULL,
    `actual_qty`   INT NOT NULL,
    `variance`     INT NOT NULL,
    PRIMARY KEY (`id`),
    KEY `fk_ai_audit`   (`audit_id`),
    KEY `fk_ai_product` (`product_id`),
    CONSTRAINT `audit_items_ibfk_1`
        FOREIGN KEY (`audit_id`)   REFERENCES `audits`   (`id`) ON DELETE CASCADE,
    CONSTRAINT `audit_items_ibfk_2`
        FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.11 Thông báo hệ thống
--   type: AUDIT | LOW_STOCK | PRODUCT_CREATED | SYSTEM | TRANSFER_ORDER | TRANSFER
--   Broadcast: 1 sự kiện → N hàng (1 hàng / user)
CREATE TABLE IF NOT EXISTS `notifications` (
    `id`         INT           NOT NULL AUTO_INCREMENT,
    `user_id`    INT           NOT NULL,
    `title`      VARCHAR(200)  NOT NULL,
    `message`    TEXT          DEFAULT NULL,
    `type`       VARCHAR(50)   DEFAULT 'info',
    `reference`  VARCHAR(100)  DEFAULT NULL,
    `read_at`    TIMESTAMP     DEFAULT NULL,
    `created_at` TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `is_read`    TINYINT(1)    NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    KEY `idx_user_id`    (`user_id`),
    KEY `idx_read_at`    (`read_at`),
    KEY `idx_created_at` (`created_at`),
    CONSTRAINT `notifications_ibfk_1`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.12 Tồn kho theo từng kho
--   Đây là bảng chính để tính tồn kho riêng biệt cho mỗi kho
--   Dùng ON DUPLICATE KEY UPDATE để upsert stock
CREATE TABLE IF NOT EXISTS `warehouse_stock` (
    `id`          INT NOT NULL AUTO_INCREMENT,
    `warehouse_id`INT NOT NULL,
    `product_id`  INT NOT NULL,
    `stock_count` INT DEFAULT 0,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_wh_product` (`warehouse_id`, `product_id`),
    KEY `fk_ws_product` (`product_id`),
    CONSTRAINT `warehouse_stock_ibfk_1`
        FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE CASCADE,
    CONSTRAINT `warehouse_stock_ibfk_2`
        FOREIGN KEY (`product_id`)   REFERENCES `products`   (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2.13 Phân quyền người dùng theo module
--   module: PRODUCT | AUDIT | TRANSFER | REPORT | SETTINGS
CREATE TABLE IF NOT EXISTS `user_permissions` (
    `id`         INT         NOT NULL AUTO_INCREMENT,
    `user_id`    INT         NOT NULL,
    `module`     VARCHAR(50) NOT NULL,
    `can_view`   TINYINT(1)  DEFAULT 1,
    `can_create` TINYINT(1)  DEFAULT 0,
    `can_edit`   TINYINT(1)  DEFAULT 0,
    `can_delete` TINYINT(1)  DEFAULT 0,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_user_module` (`user_id`, `module`),
    CONSTRAINT `user_permissions_ibfk_1`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Bật lại kiểm tra khóa ngoại
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
--  3. DỮ LIỆU MẪU
-- ============================================================

-- 3.1 Danh mục
INSERT INTO `categories` (`id`, `name`, `description`) VALUES
(1, 'Thiết bị mạng',  'Router, Switch, Cáp mạng, Đầu bấm'),
(2, 'Linh kiện PC',   'CPU, RAM, Mainboard, VGA, Nguồn'),
(3, 'Phụ kiện',       'Chuột, Bàn phím, Tai nghe, Cáp kết nối'),
(4, 'Vật tư tiêu hao','Keo tản nhiệt, Pin CMOS, Băng dính');

-- 3.2 Nhà cung cấp
INSERT INTO `suppliers` (`id`, `name`, `contact_phone`, `email`) VALUES
(1, 'Công ty CP Thiết bị mạng An Phát', '02839973322', 'contact@anphat.vn'),
(2, 'Phong Vũ Công Nghệ',               '18006867',    'cskh@phongvu.vn'),
(3, 'Nhà phân phối Viễn Sơn',           '02838326085', 'info@microstar.com.vn');

-- 3.3 Người dùng
--   QUAN TRỌNG: password_hash ở đây là plain text (dùng cho demo).
--   Trong môi trường thực, thay bằng bcrypt hash.
--   Tài khoản đăng nhập:
--     admin / 123456    (ADMIN - toàn quyền)
--     staff / 456789    (ADMIN - toàn quyền)
--     admin_quan / hash_muon_thay_thuc_te  (STAFF)
--     staff_hoa  / hash_muon_thay_thuc_te  (STAFF)
INSERT INTO `users` (`id`, `username`, `password_hash`, `full_name`, `email`, `role`, `status`) VALUES
(1, 'admin_quan', 'hash_muon_thay_thuc_te', 'Trần Văn Quân',  'quan.tran@congty.com',                    'STAFF', 'ACTIVE'),
(2, 'staff_hoa',  'hash_muon_thay_thuc_te', 'Nguyễn Thị Hoa', 'hoa.nguyen@congty.com',                   'STAFF', 'ACTIVE'),
(3, 'admin',      '123456',                 'Nguyễn Phú Quí',  'qui.np03795@sinhvien.hoasen.edu.vn',      'ADMIN', 'ACTIVE'),
(4, 'staff',      '456789',                 'Anh Vũ',          'vu.anh@congty.com',                       'ADMIN', 'ACTIVE'),
(5, 'thien',      '123456',                 'Nguyen Huu Thien', 'thien@gmai.com',                         'STAFF', 'ACTIVE');

-- 3.4 Kho hàng
INSERT INTO `warehouses` (`id`, `code`, `name`, `location`, `manager_id`, `status`) VALUES
(1, 'WH-HCM01', 'Kho Trung Tâm Quận 1',       '123 Lê Lợi, Q1, TP.HCM',                1, 'ACTIVE'),
(2, 'WH-HN01',  'Kho Phân Phối Hà Nội',        '45 Cầu Giấy, Hà Nội',                   2, 'ACTIVE'),
(3, 'WH-DN01',  'Kho Trung Chuyển Đà Nẵng',    '67 Nguyễn Văn Linh, Đà Nẵng',           3, 'ACTIVE'),
(4, 'WH-001',   'Kho Vũng Tàu',                '124 Trần Phú Phường Tam Thắng',          4, 'ACTIVE');

-- 3.5 Sản phẩm
INSERT INTO `products` (`id`, `sku`, `name`, `category_id`, `supplier_id`, `price`, `stock_count`, `min_stock_level`, `expiry_date`, `image_url`) VALUES
(1,  'NET-CAT6-305',  'Thùng Cáp mạng Dintek CAT6 305m',            1, 1, 2650000,  50,  10, NULL,         'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=500&auto=format&fit=crop&fm=jpg'),
(2,  'NET-RJ45-D',    'Hộp 100 Hạt mạng RJ45 Dintek',               1, 1,  350000, 420,  50, NULL,         'https://www.anphat.vn/images/anphat/products/DINTEK/RJ45_Plug/1501-88027/RJ45_Plug_DINTEK_Cat6_UTP.jpg'),
(3,  'NET-WIFI-TPL',  'Router Wifi TP-Link Archer AX73',             1, 2, 2150000, 122,  20, NULL,         'https://cdn.tgdd.vn/Products/Images/4727/273865/wifi-router-chuan-wifi-6-ax5400-tp-link-archer-ax73-den-100822-082519-600x600.jpg'),
(4,  'PC-CPU-I9',     'CPU Intel Core i9-14900K Box Chính Hãng',     2, 3,15500000,  12,   5, NULL,         'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=500&auto=format&fit=crop&fm=jpg'),
(5,  'PC-RAM-16G',    'RAM Corsair Vengeance LPX 16GB DDR4 3200MHz', 2, 2,  950000,  85,  20, NULL,         'https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&fm=jpg'),
(6,  'PC-SSD-1TB',    'Ổ cứng SSD Samsung 980 PRO 1TB M.2 PCIe 4.0',2, 3, 2350000,  60,  15, NULL,         'https://product.hstatic.net/200000722513/product/ng-980-pro-1tb-m-2-nvme-mz-v8p1t0bw-4_c4ff261dd6374342857f7516ca984e65_aead263e46a047cb99989f3ca4a65117.jpg'),
(7,  'ACC-MOUSE-G',   'Chuột Không Dây Logitech G304 Lightspeed',   3, 2,  850000, 150,  30, NULL,         'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500&auto=format&fit=crop&fm=jpg'),
(8,  'ACC-HDMI-2M',   'Cáp HDMI 2.0 Ugreen Dài 2m',                 3, 1,  180000, 310,  50, NULL,         'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=500&auto=format&fit=crop&fm=jpg'),
(9,  'MAT-KEO-MX4',   'Keo tản nhiệt Arctic MX-4 4g',               4, 3,  160000,  25,  10, '2026-10-24', 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&auto=format&fit=crop&fm=jpg'),
(10, 'MAT-PIN-2032',  'Vỉ 5 Pin CMOS Energizer CR2032 3V',          4, 2,   45000, 180,  50, '2026-11-02', 'https://pinthanhnam.com/wp-content/uploads/2019/02/CR2032-Energizer-vi-5-vien.jpg');

-- 3.6 Giao dịch nhập/xuất
INSERT INTO `transactions` (`id`, `product_id`, `type`, `quantity`, `reference`, `note`, `warehouse_id`, `source_name`) VALUES
(1,  4, 'IN',     20,  'PO-20240501', 'Nhập hàng lô CPU i9 từ Viễn Sơn',             1, NULL),
(2,  2, 'OUT',   -50,  'SO-9921',     'Xuất 50 hộp hạt mạng cho dự án tòa nhà A',    1, NULL),
(3,  7, 'OUT',    -2,  'SO-9922',     'Xuất bán lẻ chuột Logitech tại quầy',          1, NULL),
(4,  1, 'ADJUST',  2,  'AUDIT-001',   'Kiểm kê kho định kỳ dư 2 thùng cáp mạng',     1, NULL),
(5,  8, 'IN',    100,  'PO-20240502', 'Nhập thêm cáp HDMI Ugreen',                    1, NULL),
(7,  1, 'AUDIT',   0,  'AUDIT_1780563240466', '',                                       1, NULL),
(8,  1, 'AUDIT',   0,  'AUDIT_1780563733654', '',                                       1, NULL),
(9,  1, 'AUDIT',   0,  'AUDIT_1780564828949', '',                                       1, NULL),
(10, 1, 'AUDIT',   0,  'AUDIT_1780565276691', '',                                       1, NULL),
(11, 1, 'AUDIT',  -1,  'AUDIT_1780567008269', '',                                       1, NULL),
(12, 2, 'AUDIT',   3,  'AUDIT_1780624102519', '',                                       1, NULL),
(13, 1, 'IN',      1,  'PN-508474',  NULL,                                              3, NULL),
(14, 2, 'IN',      1,  'PN-508474',  NULL,                                              3, NULL),
(15, 1, 'IN',      1,  'PN-493162',  NULL,                                              1, NULL),
(16, 8, 'IN',      5,  'PN-019503',  NULL,                                              1, 'Công ty CP Thiết bị mạng An Phát'),
(17, 3, 'IN',      2,  'PN-615892',  NULL,                                              3, 'sssss'),
(18, 3, 'OUT',   -12,  'PX-610512',  NULL,                                              1, NULL),
(19, 1, 'AUDIT',  -1,  'AUDIT_1780975675946', '',                                       1, NULL),
(20, 9, 'IN',      3,  'PN-369234',  NULL,                                              1, 'Phong Vũ Công Nghệ');

-- 3.7 Phiếu điều chuyển kho
INSERT INTO `transfers` (`id`, `transfer_code`, `from_warehouse_id`, `to_warehouse_id`, `created_by`, `status`, `expected_date`, `notes`) VALUES
(1, 'TRF-20240503-01', 1, 2, 1, 'COMPLETED', '2024-05-04', NULL),
(2, 'TRF-20240505-02', 1, 3, 2, 'COMPLETED', '2024-05-10', NULL),
(3, 'TRF-711360',      1, 3, 1, 'COMPLETED', NULL,         'Điều chuyển ngày: 2026-06-05'),
(4, 'TRF-540166',      1, 3, 1, 'COMPLETED', NULL,         'Điều chuyển ngày: 2026-06-06'),
(5, 'TRF-865219',      1, 4, 4, 'COMPLETED', NULL,         'Điều chuyển ngày: 2026-06-11');

-- 3.8 Chi tiết phiếu điều chuyển
INSERT INTO `transfer_items` (`id`, `transfer_id`, `product_id`, `quantity`) VALUES
(1, 1, 1,  5),
(2, 1, 2, 50),
(3, 2, 4,  2),
(4, 3, 1,  1),
(5, 3, 3,  1),
(6, 4, 2,  2),
(7, 5, 2,  2);

-- 3.9 Phiếu kiểm kê
INSERT INTO `audits` (`id`, `audit_code`, `warehouse_id`, `audited_by`, `status`, `audit_date`) VALUES
(1, 'AUD-20240501-HCM', 1, 1, 'COMPLETED',   '2024-05-01'),
(2, 'AUD-20240506-HN',  2, 2, 'IN_PROGRESS', '2024-05-06');

-- 3.10 Chi tiết kiểm kê
INSERT INTO `audit_items` (`id`, `audit_id`, `product_id`, `expected_qty`, `actual_qty`, `variance`) VALUES
(1, 1, 1, 43, 45,  2),
(2, 1, 7, 150,149, -1);

-- 3.11 Tồn kho theo kho — đây là số liệu tồn kho THỰC TẾ
--   Kho 1: Kho Trung Tâm Quận 1 (WH-HCM01)
--   Kho 2: Kho Phân Phối Hà Nội  (WH-HN01)
--   Kho 3: Kho Trung Chuyển Đà Nẵng (WH-DN01)
--   Kho 4: Kho Vũng Tàu (WH-001)
INSERT INTO `warehouse_stock` (`warehouse_id`, `product_id`, `stock_count`) VALUES
-- Kho 1
(1, 1,  50), (1, 2,  418), (1, 3, 110), (1, 4,  12), (1, 5,  85),
(1, 6,  60), (1, 7,  150), (1, 8, 315), (1, 9,  28), (1, 10, 180),
-- Kho 2
(2, 1,  21), (2, 2,  155), (2, 3,  51), (2, 4,   6), (2, 5,  38),
(2, 6,  31), (2, 7,   68), (2, 8, 154), (2, 9,  10), (2, 10,  89),
-- Kho 3
(3, 1,   8), (3, 2,  102), (3, 3,  26), (3, 4,   5), (3, 5,   9),
(3, 6,   8), (3, 7,   38), (3, 8,  74), (3, 9,   4), (3, 10,  34),
-- Kho 4
(4, 2,   2);

-- 3.12 Phân quyền người dùng
--   admin (id=3) và staff (id=4): toàn quyền tất cả module
--   admin_quan (id=1), staff_hoa (id=2), thien (id=5): chỉ xem
INSERT INTO `user_permissions` (`user_id`, `module`, `can_view`, `can_create`, `can_edit`, `can_delete`) VALUES
-- admin_quan (1) — chỉ xem
(1, 'PRODUCT',  1, 0, 0, 0),
(1, 'AUDIT',    1, 0, 0, 0),
(1, 'TRANSFER', 1, 0, 0, 0),
(1, 'REPORT',   1, 0, 0, 0),
(1, 'SETTINGS', 1, 0, 0, 0),
-- staff_hoa (2) — chỉ xem
(2, 'PRODUCT',  1, 0, 0, 0),
(2, 'AUDIT',    1, 0, 0, 0),
(2, 'TRANSFER', 1, 0, 0, 0),
(2, 'REPORT',   1, 0, 0, 0),
(2, 'SETTINGS', 1, 0, 0, 0),
-- admin (3) — toàn quyền
(3, 'PRODUCT',  1, 1, 1, 1),
(3, 'AUDIT',    1, 1, 1, 1),
(3, 'TRANSFER', 1, 1, 1, 1),
(3, 'REPORT',   1, 1, 1, 1),
(3, 'SETTINGS', 1, 1, 1, 1),
-- staff (4) — toàn quyền
(4, 'PRODUCT',  1, 1, 1, 1),
(4, 'AUDIT',    1, 1, 1, 1),
(4, 'TRANSFER', 1, 1, 1, 1),
(4, 'REPORT',   1, 1, 1, 1),
(4, 'SETTINGS', 1, 1, 1, 1),
-- thien (5) — chỉ xem
(5, 'PRODUCT',  1, 0, 0, 0),
(5, 'AUDIT',    1, 0, 0, 0),
(5, 'TRANSFER', 1, 0, 0, 0),
(5, 'REPORT',   1, 0, 0, 0),
(5, 'SETTINGS', 1, 0, 0, 0);

-- ============================================================
--  4. KIỂM TRA NHANH
-- ============================================================
SELECT 'categories'      AS `table`, COUNT(*) AS `rows` FROM categories
UNION ALL
SELECT 'suppliers',        COUNT(*) FROM suppliers
UNION ALL
SELECT 'users',            COUNT(*) FROM users
UNION ALL
SELECT 'warehouses',       COUNT(*) FROM warehouses
UNION ALL
SELECT 'products',         COUNT(*) FROM products
UNION ALL
SELECT 'transactions',     COUNT(*) FROM transactions
UNION ALL
SELECT 'transfers',        COUNT(*) FROM transfers
UNION ALL
SELECT 'transfer_items',   COUNT(*) FROM transfer_items
UNION ALL
SELECT 'audits',           COUNT(*) FROM audits
UNION ALL
SELECT 'audit_items',      COUNT(*) FROM audit_items
UNION ALL
SELECT 'warehouse_stock',  COUNT(*) FROM warehouse_stock
UNION ALL
SELECT 'user_permissions', COUNT(*) FROM user_permissions;

-- ============================================================
--  XONG! Database inventory_db đã được khởi tạo thành công.
--
--  Tài khoản đăng nhập demo:
--    Username: admin    Password: 123456   (ADMIN - toàn quyền)
--    Username: staff    Password: 456789   (ADMIN - toàn quyền)
-- ============================================================
