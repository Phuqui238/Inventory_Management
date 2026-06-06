const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/reports?type=in_out_stock|inventory_value|low_stock
//   &warehouse_id=X&start=YYYY-MM-DD&end=YYYY-MM-DD
router.get('/', async (req, res) => {
    const { type = 'in_out_stock', warehouse_id, start, end } = req.query;
    const whId    = warehouse_id ? parseInt(warehouse_id) : null;
    const startDt = start || '2000-01-01';
    const endDt   = end   || '2099-12-31';

    try {
        if (type === 'in_out_stock') {
            // Xuất - Nhập - Tồn trong kỳ
            let params = [startDt, endDt, startDt, endDt];
            let whJoin = '';
            if (whId) {
                whJoin = 'LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.warehouse_id = ?';
                params = [whId, startDt, endDt, startDt, endDt, whId];
            }

            const [rows] = await db.query(`
                SELECT
                    p.id, p.sku, p.name, p.price,
                    ${whId ? 'COALESCE(ws.stock_count, 0)' : 'p.stock_count'} AS current_stock,
                    COALESCE(SUM(CASE WHEN t.type IN ('IN','AUDIT_DRAFT','AUDIT') AND t.quantity > 0
                        AND (t.warehouse_id = ${whId || 'NULL'} OR ${!whId})
                        AND DATE(t.created_at) BETWEEN ? AND ? THEN t.quantity ELSE 0 END), 0) AS total_in,
                    COALESCE(SUM(CASE WHEN t.type = 'OUT'
                        AND (t.warehouse_id = ${whId || 'NULL'} OR ${!whId})
                        AND DATE(t.created_at) BETWEEN ? AND ? THEN ABS(t.quantity) ELSE 0 END), 0) AS total_out
                FROM products p
                ${whJoin}
                LEFT JOIN transactions t ON t.product_id = p.id
                GROUP BY p.id, p.sku, p.name, p.price${whId ? ', ws.stock_count' : ', p.stock_count'}
                ORDER BY p.name ASC
            `, params);

            // Tính tồn đầu kỳ: tồn đầu = tồn hiện tại - nhập kỳ + xuất kỳ
            const result = rows.map(r => ({
                ...r,
                open_stock:  Math.max(0, r.current_stock - r.total_in + r.total_out),
                close_stock: r.current_stock,
                total_value: r.current_stock * r.price,
            }));
            return res.json(result);
        }

        if (type === 'inventory_value') {
            // Giá trị tồn kho hiện tại
            let query, params = [];
            if (whId) {
                query = `
                    SELECT p.id, p.sku, p.name, p.price, p.min_stock_level,
                           COALESCE(ws.stock_count, 0) AS stock_count,
                           COALESCE(ws.stock_count, 0) * p.price AS total_value,
                           c.name AS category_name
                    FROM products p
                    LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.warehouse_id = ?
                    LEFT JOIN categories c ON c.id = p.category_id
                    ORDER BY total_value DESC
                `;
                params = [whId];
            } else {
                query = `
                    SELECT p.id, p.sku, p.name, p.price, p.min_stock_level,
                           p.stock_count,
                           p.stock_count * p.price AS total_value,
                           c.name AS category_name
                    FROM products p
                    LEFT JOIN categories c ON c.id = p.category_id
                    ORDER BY total_value DESC
                `;
            }
            const [rows] = await db.query(query, params);
            return res.json(rows);
        }

        if (type === 'low_stock') {
            // Sản phẩm sắp / đã hết hàng
            let query, params = [];
            if (whId) {
                query = `
                    SELECT p.id, p.sku, p.name, p.price, p.min_stock_level,
                           COALESCE(ws.stock_count, 0) AS stock_count,
                           c.name AS category_name
                    FROM products p
                    LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.warehouse_id = ?
                    LEFT JOIN categories c ON c.id = p.category_id
                    WHERE COALESCE(ws.stock_count, 0) <= p.min_stock_level
                    ORDER BY stock_count ASC
                `;
                params = [whId];
            } else {
                query = `
                    SELECT p.id, p.sku, p.name, p.price, p.min_stock_level,
                           p.stock_count, c.name AS category_name
                    FROM products p
                    LEFT JOIN categories c ON c.id = p.category_id
                    WHERE p.stock_count <= p.min_stock_level
                    ORDER BY p.stock_count ASC
                `;
            }
            const [rows] = await db.query(query, params);
            return res.json(rows);
        }

        res.status(400).json({ error: 'Loại báo cáo không hợp lệ' });
    } catch (err) {
        console.error('Report error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/reports/summary?warehouse_id=X
router.get('/summary', async (req, res) => {
    const { warehouse_id } = req.query;
    const whId = warehouse_id ? parseInt(warehouse_id) : null;
    try {
        // Tổng giá trị tồn kho
        const [[{ total_value }]] = await db.query(
            whId
                ? 'SELECT COALESCE(SUM(p.price * ws.stock_count),0) AS total_value FROM warehouse_stock ws JOIN products p ON p.id=ws.product_id WHERE ws.warehouse_id=?'
                : 'SELECT COALESCE(SUM(price * stock_count),0) AS total_value FROM products',
            whId ? [whId] : []
        );

        // Số sản phẩm sắp hết
        const [[{ low_stock }]] = await db.query(
            whId
                ? 'SELECT COUNT(*) AS low_stock FROM warehouse_stock ws JOIN products p ON p.id=ws.product_id WHERE ws.warehouse_id=? AND ws.stock_count<=p.min_stock_level'
                : 'SELECT COUNT(*) AS low_stock FROM products WHERE stock_count<=min_stock_level',
            whId ? [whId] : []
        );

        // Tổng nhập / xuất 7 ngày gần nhất (theo ngày)
        const whCond = whId ? `AND warehouse_id=${whId}` : '';
        const [trend] = await db.query(`
            SELECT
                DATE(created_at) AS day,
                SUM(CASE WHEN type='IN'  AND quantity>0 THEN quantity ELSE 0 END) AS total_in,
                SUM(CASE WHEN type='OUT' THEN ABS(quantity) ELSE 0 END) AS total_out
            FROM transactions
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) ${whCond}
            GROUP BY DATE(created_at)
            ORDER BY day ASC
        `);

        // Nhập / xuất tháng này
        const [[{ month_in }]] = await db.query(
            `SELECT COALESCE(SUM(quantity),0) AS month_in FROM transactions WHERE type='IN' AND quantity>0 AND MONTH(created_at)=MONTH(CURDATE()) AND YEAR(created_at)=YEAR(CURDATE()) ${whCond}`
        );
        const [[{ month_out }]] = await db.query(
            `SELECT COALESCE(SUM(ABS(quantity)),0) AS month_out FROM transactions WHERE type='OUT' AND MONTH(created_at)=MONTH(CURDATE()) AND YEAR(created_at)=YEAR(CURDATE()) ${whCond}`
        );

        res.json({ total_value, low_stock, trend, month_in, month_out });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
