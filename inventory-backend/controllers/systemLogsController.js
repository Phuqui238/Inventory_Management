const db = require('../config/db');

exports.getLogs = async (req, res) => {
    const { type, from, to, search, page = 1, limit = 50 } = req.query;

    const dateFrom = from ? `${from} 00:00:00` : '2020-01-01 00:00:00';
    const dateTo   = to   ? `${to} 23:59:59`   : '2099-12-31 23:59:59';
    const lim      = Math.min(parseInt(limit) || 50, 200);
    const offset   = (Math.max(parseInt(page) || 1, 1) - 1) * lim;

    try {
        const [txRows] = await db.query(`
            SELECT
                CONCAT('tx-', t.id) AS log_id,
                CASE t.type
                    WHEN 'IN'  THEN 'INBOUND'
                    WHEN 'OUT' THEN 'OUTBOUND'
                    ELSE 'ADJUST'
                END AS action_type,
                CASE t.type
                    WHEN 'IN'  THEN 'Nhập kho'
                    WHEN 'OUT' THEN 'Xuất kho'
                    ELSE 'Điều chỉnh tồn kho'
                END AS action_label,
                TRIM(CONCAT(
                    CASE t.type WHEN 'IN' THEN '+' WHEN 'OUT' THEN '-' ELSE '±' END,
                    ABS(t.quantity), ' × ', COALESCE(p.name, 'N/A'),
                    CASE WHEN w.name IS NOT NULL THEN CONCAT(' tại ', w.name) ELSE '' END,
                    CASE WHEN t.source_name IS NOT NULL AND t.source_name <> '' THEN CONCAT(' (', t.source_name, ')') ELSE '' END,
                    CASE WHEN t.note IS NOT NULL AND t.note <> '' THEN CONCAT(' — ', t.note) ELSE '' END
                )) AS description,
                COALESCE(t.reference, '') AS ref,
                w.name                    AS warehouse_name,
                p.name                    AS entity_name,
                NULL                      AS actor_name,
                t.created_at
            FROM transactions t
            LEFT JOIN products p   ON p.id = t.product_id
            LEFT JOIN warehouses w ON w.id = t.warehouse_id
            WHERE t.type IN ('IN', 'OUT', 'ADJUST')
              AND t.created_at BETWEEN ? AND ?
        `, [dateFrom, dateTo]);

        const [ntRows] = await db.query(`
            SELECT
                CONCAT('nt-', MIN(n.id))        AS log_id,
                n.type                           AS action_type,
                n.title                          AS action_label,
                MIN(n.message)                   AS description,
                MIN(COALESCE(n.reference, ''))   AS ref,
                wf.name                          AS warehouse_name,
                NULL                             AS entity_name,
                u.full_name                      AS actor_name,
                MIN(n.created_at)                AS created_at
            FROM notifications n
            LEFT JOIN transfers tf
                ON n.type IN ('TRANSFER_ORDER','TRANSFER')
               AND tf.transfer_code = n.reference
            LEFT JOIN users u  ON u.id  = tf.created_by
            LEFT JOIN warehouses wf ON wf.id = tf.from_warehouse_id
            WHERE n.type IN (
                'AUDIT', 'LOW_STOCK', 'PRODUCT_CREATED', 'SYSTEM',
                'TRANSFER_ORDER', 'TRANSFER'
            )
              AND n.created_at BETWEEN ? AND ?
            GROUP BY
                n.type,
                n.title,
                COALESCE(n.reference, CONCAT('__', n.title, '__')),
                DATE(n.created_at),
                HOUR(n.created_at),
                MINUTE(n.created_at),
                wf.name,
                u.full_name
        `, [dateFrom, dateTo]);

        let all = [...txRows, ...ntRows];

        if (type && type !== 'all') {
            all = all.filter(r => r.action_type === type);
        }
        if (search) {
            const s = search.toLowerCase();
            all = all.filter(r =>
                r.description?.toLowerCase().includes(s)   ||
                r.ref?.toLowerCase().includes(s)            ||
                r.warehouse_name?.toLowerCase().includes(s) ||
                r.entity_name?.toLowerCase().includes(s)    ||
                r.actor_name?.toLowerCase().includes(s)     ||
                r.action_label?.toLowerCase().includes(s)
            );
        }

        all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        const stats = {};
        for (const r of all) stats[r.action_type] = (stats[r.action_type] || 0) + 1;

        const total      = all.length;
        const totalPages = Math.ceil(total / lim) || 1;
        const logs       = all.slice(offset, offset + lim);

        res.json({ logs, total, stats, page: parseInt(page), totalPages });
    } catch (err) {
        console.error('[system-logs] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
};
