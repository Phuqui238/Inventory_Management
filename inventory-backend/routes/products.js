const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { notifyProductCreated } = require('../utils/notificationHelper');

// Lấy danh sách sản phẩm — tồn kho theo warehouse_id nếu có
router.get('/', async (req, res) => {
    const warehouseId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    try {
        let query, params;
        if (warehouseId) {
            query = `
                SELECT p.*, c.name AS category_name, s.name AS supplier_name,
                       COALESCE(ws.stock_count, 0) AS stock_count
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                LEFT JOIN suppliers  s ON p.supplier_id  = s.id
                LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.warehouse_id = ?
                ORDER BY p.created_at DESC
            `;
            params = [warehouseId];
        } else {
            query = `
                SELECT p.*, c.name AS category_name, s.name AS supplier_name
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                LEFT JOIN suppliers  s ON p.supplier_id  = s.id
                ORDER BY p.created_at DESC
            `;
            params = [];
        }
        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/:id', async (req, res) => {
    const warehouseId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    try {
        let rows;
        if (warehouseId) {
            [rows] = await db.query(
                `SELECT p.*, COALESCE(ws.stock_count, 0) AS stock_count
                 FROM products p
                 LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.warehouse_id = ?
                 WHERE p.id = ?`,
                [warehouseId, req.params.id]
            );
        } else {
            [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        }
        if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', async (req, res) => {
    const { sku, name, category_id, supplier_id, price, stock_count, min_stock_level, expiry_date, image_url, user_id, warehouse_id } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO products (sku, name, category_id, supplier_id, price, stock_count, min_stock_level, expiry_date, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [sku, name, category_id, supplier_id, price, stock_count || 0, min_stock_level || 10, expiry_date, image_url]
        );
        const newId = result.insertId;

        // Seed warehouse_stock: warehouse được chỉ định nhận stock ban đầu, các kho khác = 0
        const [warehouses] = await connection.query('SELECT id FROM warehouses');
        const targetWh = warehouse_id ? parseInt(warehouse_id) : (warehouses[0]?.id || 1);
        for (const wh of warehouses) {
            const qty = wh.id === targetWh ? (stock_count || 0) : 0;
            await connection.query(
                'INSERT IGNORE INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?, ?, ?)',
                [wh.id, newId, qty]
            );
        }

        await connection.commit();
        try { await notifyProductCreated(name, sku, user_id || null); } catch (_) {}
        res.status(201).json({ id: newId, message: 'Thêm sản phẩm thành công' });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

router.put('/:id', async (req, res) => {
    const { sku, name, category_id, supplier_id, price, stock_count, min_stock_level, expiry_date, image_url, warehouse_id } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(
            `UPDATE products SET sku=?, name=?, category_id=?, supplier_id=?,
             price=?, stock_count=?, min_stock_level=?, expiry_date=?, image_url=? WHERE id=?`,
            [sku, name, category_id, supplier_id, price, stock_count, min_stock_level, expiry_date, image_url, req.params.id]
        );
        // Cập nhật warehouse_stock nếu có warehouse_id
        if (warehouse_id) {
            await connection.query(
                'INSERT INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?,?,?) ON DUPLICATE KEY UPDATE stock_count=VALUES(stock_count)',
                [warehouse_id, req.params.id, stock_count]
            );
        }
        await connection.commit();
        res.json({ message: 'Cập nhật thành công' });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// Cập nhật stock cho 1 kho cụ thể
router.put('/:id/stock', async (req, res) => {
    const { stock_count, warehouse_id } = req.body;
    if (stock_count === undefined) return res.status(400).json({ message: 'stock_count is required' });
    try {
        if (warehouse_id) {
            await db.query(
                'INSERT INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?,?,?) ON DUPLICATE KEY UPDATE stock_count=VALUES(stock_count)',
                [warehouse_id, req.params.id, stock_count]
            );
        } else {
            await db.query('UPDATE products SET stock_count = ? WHERE id = ?', [stock_count, req.params.id]);
        }
        const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.json({ message: 'Xóa thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
