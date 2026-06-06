-- Migration: Add notifications table
-- This script creates the notifications table to support the notification system

USE inventory_db;

-- Create Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(20) DEFAULT 'SYSTEM' COMMENT 'AUDIT, TRANSFER, TRANSFER_ORDER, LOW_STOCK, SYSTEM, INBOUND, OUTBOUND, ADJUSTMENT, PRODUCT_CREATED',
  reference_id VARCHAR(100),
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_is_read (is_read),
  INDEX idx_created_at (created_at),
  INDEX idx_type (type)
);

-- Verify the table was created
DESCRIBE notifications;
