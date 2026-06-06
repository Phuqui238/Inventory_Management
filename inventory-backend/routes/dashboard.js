const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Thống kê tổng quan — filter theo warehouse_id nếu có
router.get('/stats', async (req, res) => {
    const whId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    try {
        let totalProducts, totalValue, lowStockCount, expiringCount;

        if (whId) {
            // Tổng sản phẩm tồn tại trong kho (stock > 0)
            [[{ total_products }]] = await db.query(
                'SELECT COUNT(*) AS total_products FROM warehouse_stock WHERE warehouse_id = ? AND stock_count > 0',
                [whId]
            );
            totalProducts = total_products;

            // Tổng giá trị kho (warehouse_stock.stock_count * products.price)
            [[{ total_value }]] = await db.query(
                `SELECT COALESCE(SUM(p.price * ws.stock_count), 0) AS total_value
                 FROM warehouse_stock ws JOIN products p ON p.id = ws.product_id
                 WHERE ws.warehouse_id = ?`,
                [whId]
            );
            totalValue = total_value;

            // Cảnh báo hết hàng (tồn kho kho <= min_stock_level)
            [[{ low_stock_count }]] = await db.query(
                `SELECT COUNT(*) AS low_stock_count
                 FROM warehouse_stock ws JOIN products p ON p.id = ws.product_id
                 WHERE ws.warehouse_id = ? AND ws.stock_count <= p.min_stock_level`,
                [whId]
            );
            lowStockCount = low_stock_count;

        } else {
            [[{ total_products }]] = await db.query('SELECT COUNT(id) AS total_products FROM products');
            totalProducts = total_products;

            [[{ total_value }]] = await db.query('SELECT SUM(price * stock_count) AS total_value FROM products');
            totalValue = total_value || 0;

            [[{ low_stock_count }]] = await db.query('SELECT COUNT(id) AS low_stock_count FROM products WHERE stock_count <= min_stock_level');
            lowStockCount = low_stock_count;
        }

        // Sắp hết hạn — không phụ thuộc kho
        const [[{ expiring_count }]] = await db.query(
            'SELECT COUNT(id) AS expiring_count FROM products WHERE expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY) AND expiry_date >= CURDATE()'
        );

        res.json({ totalProducts, totalValue, lowStockCount, expiringCount: expiring_count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Sản phẩm sắp hết hàng tại kho
router.get('/low-stock', async (req, res) => {
    const whId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    try {
        let rows;
        if (whId) {
            [rows] = await db.query(
                `SELECT p.*, ws.stock_count
                 FROM warehouse_stock ws JOIN products p ON p.id = ws.product_id
                 WHERE ws.warehouse_id = ? AND ws.stock_count <= p.min_stock_level
                 ORDER BY ws.stock_count ASC LIMIT 10`,
                [whId]
            );
        } else {
            [rows] = await db.query('SELECT * FROM products WHERE stock_count <= min_stock_level ORDER BY stock_count ASC LIMIT 10');
        }
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Hoạt động gần đây tại kho
router.get('/recent-activities', async (req, res) => {
    const whId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    const where = whId ? 'WHERE t.warehouse_id = ?' : '';
    const params = whId ? [whId] : [];
    try {
        const [rows] = await db.query(
            `SELECT t.*, p.name AS product_name
             FROM transactions t INNER JOIN products p ON t.product_id = p.id
             ${where}
             ORDER BY t.created_at DESC LIMIT 10`,
            params
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
