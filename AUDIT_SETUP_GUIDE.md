# Audit Setup Guide

## Issue: Data Truncated for Column 'type'

### Problem
When submitting audit transactions, you get the error:
```
Error: Data truncated for column 'type' at row 1
```

### Root Cause
The `transactions` table's `type` column was defined as `VARCHAR(1)` or `CHAR(1)`, which can only hold a single character. However, the application uses transaction types like:
- `AUDIT` (5 characters)
- `AUDIT_DRAFT` (11 characters)  
- `TRANSFER` (8 characters)
- `IN` (2 characters)
- `OUT` (3 characters)
- `ADJUST` (6 characters)

## Solution

### Step 1: Backup Your Database
```sql
-- Optional: Create a backup of your data
mysqldump -u root -p123456 inventory_db > inventory_db_backup.sql
```

### Step 2: Run Database Setup (Fresh Database)
If you're setting up for the first time, run:
```bash
mysql -u root -p123456 < setup_database.sql
```

This creates all tables with the correct schema, including:
- `transactions.type` as `VARCHAR(20)`
- Proper indexes for performance
- Foreign key constraints

### Step 3: Fix Existing Database (Migration)
If you have an existing database with the wrong schema, run:
```bash
mysql -u root -p123456 inventory_db < migration_fix_transactions_type.sql
```

This migration:
- Alters the `type` column from `VARCHAR(1)` to `VARCHAR(20)`
- Adds performance indexes if they don't exist
- Preserves all existing data

### Step 4: Verify the Fix
Run this query to confirm the change:
```sql
USE inventory_db;
DESCRIBE transactions;
```

The `type` column should now show: `varchar(20)` in the Type column.

### Step 5: Test the Application
1. Restart the backend server:
   ```bash
   npm run dev
   # or
   nodemon server
   ```

2. Try submitting an audit transaction again - it should now work

## How to Run SQL Scripts

### Option A: Using MySQL Command Line
```bash
# Navigate to the project directory
cd D:\Vu.dev\DACN

# Run the setup script
mysql -u root -p123456 < setup_database.sql

# Or run the migration script
mysql -u root -p123456 inventory_db < migration_fix_transactions_type.sql
```

### Option B: Using MySQL Workbench or phpMyAdmin
1. Open your SQL client
2. Copy and paste the SQL script content
3. Execute it

### Option C: Using Node.js Backend
The backend can be configured to auto-run migrations on startup (if implemented).

## Database Schema Overview

### Transactions Table
```sql
CREATE TABLE transactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  type VARCHAR(20) NOT NULL,  -- FIXED: Now supports longer type names
  quantity INT,
  reference VARCHAR(100),
  note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_reference (reference),
  INDEX idx_product_id (product_id),
  INDEX idx_type (type),
  INDEX idx_created_at (created_at)
);
```

## Supported Transaction Types
- **IN**: Inbound transaction (receiving stock)
- **OUT**: Outbound transaction (shipping stock)
- **ADJUST**: Stock adjustment/correction
- **AUDIT**: Final audit/inventory count
- **AUDIT_DRAFT**: Draft audit (not finalized)
- **TRANSFER**: Inter-warehouse transfer

## Troubleshooting

### Still Getting "Data Truncated" Error?
1. Verify the column size:
   ```sql
   SHOW CREATE TABLE transactions;
   ```
2. Check that it shows `type varchar(20)` or larger
3. If not, manually run the ALTER command:
   ```sql
   ALTER TABLE transactions MODIFY COLUMN type VARCHAR(20) NOT NULL;
   ```

### Can't Connect to Database?
- Verify MySQL is running on `localhost:3306`
- Check credentials: `user: root`, `password: 123456`
- Verify database `inventory_db` exists

### Still Having Issues?
Check the backend server logs for more detailed error messages:
```
d:\Vu.dev\DACN\inventory-backend\routes\transactions.js:46:34
```
