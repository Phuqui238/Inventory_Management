-- Migration: Fix transactions table 'type' column size
-- This script increases the 'type' column from VARCHAR(1) to VARCHAR(20) 
-- to support transaction types like 'AUDIT', 'AUDIT_DRAFT', 'TRANSFER', etc.

USE inventory_db;

-- Check current table structure
DESCRIBE transactions;

-- Alter the type column to support longer transaction type names
ALTER TABLE transactions MODIFY COLUMN type VARCHAR(20) NOT NULL COMMENT 'Transaction type: IN, OUT, ADJUST, AUDIT, AUDIT_DRAFT, TRANSFER';

-- Verify the change
DESCRIBE transactions;

-- Add index on type column if it doesn't exist (for better query performance)
ALTER TABLE transactions ADD INDEX IF NOT EXISTS idx_type (type);

-- Add index on reference column if it doesn't exist
ALTER TABLE transactions ADD INDEX IF NOT EXISTS idx_reference (reference);

-- Add index on created_at column if it doesn't exist
ALTER TABLE transactions ADD INDEX IF NOT EXISTS idx_created_at (created_at);
