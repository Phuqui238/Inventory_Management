const db = require('../config/db');
const {
    notifyTransferOrder,
    notifyTransferStarted,
    notifyTransferCompleted,
    notifyTransferCancelled,
} = require('../utils/notificationHelper');

exports.getAll = async (req, res) => {
    try {
        const [transfers] = await db.query(`
            SELECT
                t.*,
                w1.name AS from_warehouse_name,
                w2.name AS to_warehouse_name,
                u.full_name AS creator_name,
                (SELECT SUM(quantity) FROM transfer_items WHERE transfer_id = t.id) AS total_items
            FROM transfers t
            LEFT JOIN warehouses w1 ON t.from_warehouse_id = w1.id
            LEFT JOIN warehouses w2 ON t.to_warehouse_id   = w2.id
            LEFT JOIN users u       ON t.created_by        = u.id
            ORDER BY t.created_at DESC
        `);
        for (const transfer of transfers) {
            const [items] = await db.query(`
                SELECT ti.*, p.name AS product_name, p.sku, p.image_url
                FROM transfer_items ti
                JOIN products p ON ti.product_id = p.id
                WHERE ti.transfer_id = ?
            `, [transfer.id]);
            transfer.items = items;
        }
        res.json(transfers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.create = async (req, res) => {
    const { transfer_code, from_warehouse_id, to_warehouse_id, created_by, status, notes, items } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        if (status === 'IN_TRANSIT') {
            for (const item of items) {
                const [[stock]] = await connection.query(
                    'SELECT stock_count FROM warehouse_stock WHERE warehouse_id = ? AND product_id = ?',
                    [from_warehouse_id, item.product_id]
                );
                if (!stock || stock.stock_count < item.quantity) {
                    const [[prod]] = await connection.query('SELECT name FROM products WHERE id = ?', [item.product_id]);
                    await connection.rollback();
                    return res.status(400).json({
                        error: `Không đủ tồn kho cho "${prod?.name || 'sản phẩm'}". Hiện có: ${stock?.stock_count ?? 0}, yêu cầu: ${item.quantity}`,
                    });
                }
            }
        }

        const [result] = await connection.query(
            'INSERT INTO transfers (transfer_code, from_warehouse_id, to_warehouse_id, created_by, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
            [transfer_code, from_warehouse_id, to_warehouse_id, created_by, status, notes]
        );
        const transferId = result.insertId;

        for (const item of items) {
            await connection.query(
                'INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES (?, ?, ?)',
                [transferId, item.product_id, item.quantity]
            );
        }

        if (status === 'IN_TRANSIT') {
            for (const item of items) {
                await connection.query(
                    'UPDATE warehouse_stock SET stock_count = stock_count - ? WHERE warehouse_id = ? AND product_id = ?',
                    [item.quantity, from_warehouse_id, item.product_id]
                );
            }
        }

        await connection.commit();

        const [[fromWh]] = await db.query('SELECT name FROM warehouses WHERE id = ?', [from_warehouse_id]);
        const [[toWh]]   = await db.query('SELECT name FROM warehouses WHERE id = ?', [to_warehouse_id]);
        const totalQty   = items.reduce((s, i) => s + i.quantity, 0);

        await notifyTransferOrder(transfer_code, fromWh?.name, toWh?.name, items.length, created_by || null);
        if (status === 'IN_TRANSIT') {
            await notifyTransferStarted(transfer_code, fromWh?.name, toWh?.name, totalQty, created_by || null);
        }

        res.status(201).json({ message: 'Tạo phiếu điều chuyển thành công', id: transferId });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
};

exports.updateStatus = async (req, res) => {
    const { status }   = req.body;
    const transferId   = parseInt(req.params.id);
    const connection   = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [[transfer]] = await connection.query('SELECT * FROM transfers WHERE id = ?', [transferId]);
        if (!transfer) {
            await connection.rollback();
            return res.status(404).json({ error: 'Không tìm thấy phiếu điều chuyển' });
        }

        const [items]    = await connection.query('SELECT * FROM transfer_items WHERE transfer_id = ?', [transferId]);
        const prevStatus = transfer.status;

        // PENDING → IN_TRANSIT: kiểm tra và trừ tồn kho nguồn
        if (status === 'IN_TRANSIT' && prevStatus === 'PENDING') {
            for (const item of items) {
                const [[stock]] = await connection.query(
                    'SELECT stock_count FROM warehouse_stock WHERE warehouse_id = ? AND product_id = ?',
                    [transfer.from_warehouse_id, item.product_id]
                );
                if (!stock || stock.stock_count < item.quantity) {
                    const [[prod]] = await connection.query('SELECT name FROM products WHERE id = ?', [item.product_id]);
                    await connection.rollback();
                    return res.status(400).json({
                        error: `Không đủ tồn kho cho "${prod?.name}". Hiện có: ${stock?.stock_count ?? 0}, cần: ${item.quantity}`,
                    });
                }
            }
            for (const item of items) {
                await connection.query(
                    'UPDATE warehouse_stock SET stock_count = stock_count - ? WHERE warehouse_id = ? AND product_id = ?',
                    [item.quantity, transfer.from_warehouse_id, item.product_id]
                );
            }
        }

        // IN_TRANSIT → COMPLETED: cộng tồn kho đích
        if (status === 'COMPLETED' && prevStatus === 'IN_TRANSIT') {
            for (const item of items) {
                await connection.query(
                    `INSERT INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE stock_count = stock_count + VALUES(stock_count)`,
                    [transfer.to_warehouse_id, item.product_id, item.quantity]
                );
            }
        }

        // IN_TRANSIT → CANCELLED: hoàn lại tồn kho nguồn
        if (status === 'CANCELLED' && prevStatus === 'IN_TRANSIT') {
            for (const item of items) {
                await connection.query(
                    `INSERT INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE stock_count = stock_count + VALUES(stock_count)`,
                    [transfer.from_warehouse_id, item.product_id, item.quantity]
                );
            }
        }

        await connection.query('UPDATE transfers SET status = ? WHERE id = ?', [status, transferId]);
        await connection.commit();

        const [[fromWh]] = await db.query('SELECT name FROM warehouses WHERE id = ?', [transfer.from_warehouse_id]);
        const [[toWh]]   = await db.query('SELECT name FROM warehouses WHERE id = ?', [transfer.to_warehouse_id]);
        const totalQty   = items.reduce((s, i) => s + i.quantity, 0);

        if (status === 'IN_TRANSIT' && prevStatus === 'PENDING') {
            await notifyTransferStarted(transfer.transfer_code, fromWh?.name, toWh?.name, totalQty);
        } else if (status === 'COMPLETED' && prevStatus === 'IN_TRANSIT') {
            await notifyTransferCompleted(transfer.transfer_code, fromWh?.name, toWh?.name, totalQty);
        } else if (status === 'CANCELLED' && prevStatus === 'IN_TRANSIT') {
            await notifyTransferCancelled(transfer.transfer_code, fromWh?.name, totalQty);
        }

        res.json({ message: 'Cập nhật trạng thái thành công' });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
};

exports.remove = async (req, res) => {
    try {
        await db.query('DELETE FROM transfers WHERE id = ?', [req.params.id]);
        res.json({ message: 'Xóa thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
