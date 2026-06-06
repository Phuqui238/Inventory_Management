-- Fix transactions table type column
USE inventory_db;

-- Modify the type column to support longer transaction type names
ALTER TABLE transactions MODIFY COLUMN type VARCHAR(20) NOT NULL;

-- Verify the change
DESCRIBE transactions;

-- Show the type column details
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'transactions' AND COLUMN_NAME = 'type';
