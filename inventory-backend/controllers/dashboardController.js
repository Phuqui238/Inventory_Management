const db = require('../config/db');

exports.getStats = async (req, res) => {
    const whId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    try {
        let totalProducts, totalValue, lowStockCount;

        if (whId) {
            [[{ total_products }]] = await db.query(
                'SELECT COUNT(*) AS total_products FROM warehouse_stock WHERE warehouse_id = ? AND stock_count > 0',
                [whId]
            );
            totalProducts = total_products;

            [[{ total_value }]] = await db.query(
                `SELECT COALESCE(SUM(p.price * ws.stock_count), 0) AS total_value
                 FROM warehouse_stock ws JOIN products p ON p.id = ws.product_id
                 WHERE ws.warehouse_id = ?`,
                [whId]
            );
            totalValue = total_value;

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
            [[{ total_value }]]    = await db.query('SELECT SUM(price * stock_count) AS total_value FROM products');
            totalValue = total_value || 0;
            [[{ low_stock_count }]] = await db.query('SELECT COUNT(id) AS low_stock_count FROM products WHERE stock_count <= min_stock_level');
            lowStockCount = low_stock_count;
        }

        const [[{ expiring_count }]] = await db.query(
            'SELECT COUNT(id) AS expiring_count FROM products WHERE expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY) AND expiry_date >= CURDATE()'
        );

        res.json({ totalProducts, totalValue, lowStockCount, expiringCount: expiring_count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getLowStock = async (req, res) => {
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
            [rows] = await db.query(
                'SELECT * FROM products WHERE stock_count <= min_stock_level ORDER BY stock_count ASC LIMIT 10'
            );
        }
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getRecentActivities = async (req, res) => {
    const whId   = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    const where  = whId ? 'WHERE t.warehouse_id = ?' : '';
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
};

exports.getChart = async (req, res) => {
    const whId   = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    const days   = Math.min(parseInt(req.query.days) || 7, 90);
    const whCond = whId ? 'AND warehouse_id = ?' : '';
    const params = whId ? [days, whId] : [days];
    try {
        const [rows] = await db.query(
            `SELECT
                DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
                SUM(CASE WHEN type = 'IN'  THEN quantity      ELSE 0 END) AS in_qty,
                SUM(CASE WHEN type = 'OUT' THEN ABS(quantity) ELSE 0 END) AS out_qty
             FROM transactions
             WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
             ${whCond}
             GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
             ORDER BY date ASC`,
            params
        );

        const result = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const found   = rows.find(r => r.date === dateStr);
            result.push({ date: dateStr, in_qty: found ? Number(found.in_qty) : 0, out_qty: found ? Number(found.out_qty) : 0 });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
