const db = require('../config/db');
const { notifyAuditCompleted, notifyInbound, notifyOutbound, notifyAdjustment } = require('../utils/notificationHelper');

exports.getAll = async (req, res) => {
    const warehouseId = req.query.warehouse_id ? parseInt(req.query.warehouse_id) : null;
    const type        = req.query.type || null;
    try {
        const where  = [];
        const params = [];
        if (warehouseId) { where.push('t.warehouse_id = ?'); params.push(warehouseId); }
        if (type)        { where.push('t.type = ?');         params.push(type); }
        const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

        const [rows] = await db.query(
            `SELECT t.*, p.name AS product_name, p.sku, p.price
             FROM transactions t
             INNER JOIN products p ON t.product_id = p.id
             ${whereClause}
             ORDER BY t.created_at DESC`,
            params
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.create = async (req, res) => {
    const { items, type, reference, note, user_id, total_discrepancies, warehouse_id, source_name } = req.body;
    const whId = warehouse_id ? parseInt(warehouse_id) : 1;

    console.log('=== POST /transactions ===');
    console.log('Body nhận được:', req.body);
    console.log('Type:', type, '| Items:', items, '| Reference:', reference);
    console.log('========================');

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        if (type === 'AUDIT' || type === 'AUDIT_DRAFT') {
            for (const item of items) {
                const qty = item.diff || 0;
                await connection.query(
                    'INSERT INTO transactions (product_id, type, quantity, reference, note, warehouse_id, source_name) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [item.product_id, type, qty, reference, item.note, whId, source_name || null]
                );
                await connection.query(
                    `INSERT INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?,?,?)
                     ON DUPLICATE KEY UPDATE stock_count = VALUES(stock_count)`,
                    [whId, item.product_id, item.quantity]
                );
            }
            if (type === 'AUDIT' && user_id) {
                try { await notifyAuditCompleted(reference, items.length, total_discrepancies || 0, user_id); }
                catch (e) { console.warn('Không thể tạo thông báo:', e.message); }
            }
        } else {
            for (const item of items) {
                let qty = item.quantity;

                if (type === 'OUT') {
                    qty = -Math.abs(item.quantity);
                    const [stock] = await connection.query(
                        'SELECT stock_count FROM warehouse_stock WHERE warehouse_id = ? AND product_id = ?',
                        [whId, item.product_id]
                    );
                    const available = stock[0]?.stock_count ?? 0;
                    if (available < Math.abs(item.quantity)) {
                        throw new Error(`Không đủ hàng cho sản phẩm ID ${item.product_id} tại kho này (còn ${available})`);
                    }
                } else if (type === 'IN') {
                    qty = Math.abs(item.quantity);

                    // Nếu phiếu nhập có đơn giá và khác giá hiện tại -> cập nhật giá vốn
                    // bình quân gia quyền: (tồn cũ * giá cũ + SL nhập * giá nhập) / (tồn cũ + SL nhập)
                    if (item.unit_price != null && Number(item.unit_price) >= 0) {
                        const newPrice = Math.round(Number(item.unit_price));
                        const [[prod]] = await connection.query(
                            'SELECT price FROM products WHERE id = ?',
                            [item.product_id]
                        );
                        const oldPrice = Number(prod?.price ?? newPrice);
                        const [[onHand]] = await connection.query(
                            'SELECT COALESCE(SUM(stock_count),0) AS qty FROM warehouse_stock WHERE product_id = ?',
                            [item.product_id]
                        );
                        const oldQty = Number(onHand?.qty ?? 0);

                        let avgPrice = newPrice;
                        if (oldQty > 0 && newPrice !== oldPrice) {
                            avgPrice = Math.round((oldQty * oldPrice + qty * newPrice) / (oldQty + qty));
                        }
                        await connection.query(
                            'UPDATE products SET price = ? WHERE id = ?',
                            [avgPrice, item.product_id]
                        );
                    }
                }

                await connection.query(
                    'INSERT INTO transactions (product_id, type, quantity, reference, note, warehouse_id, source_name) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [item.product_id, type, qty, reference, item.note, whId, source_name || null]
                );
                await connection.query(
                    `INSERT INTO warehouse_stock (warehouse_id, product_id, stock_count) VALUES (?,?,GREATEST(0,?))
                     ON DUPLICATE KEY UPDATE stock_count = GREATEST(0, stock_count + ?)`,
                    [whId, item.product_id, qty, qty]
                );
            }

            if (user_id) {
                if (type === 'IN')     await notifyInbound(reference, items.length, user_id);
                else if (type === 'OUT')    await notifyOutbound(reference, items.length, user_id);
                else if (type === 'ADJUST') await notifyAdjustment(reference, items.length, user_id);
            }
        }

        await connection.commit();
        res.status(201).json({
            message: type === 'AUDIT' || type === 'AUDIT_DRAFT'
                ? 'Kiểm kê đã được lưu và tồn kho đã được cập nhật'
                : 'Tạo phiếu thành công',
        });
    } catch (err) {
        await connection.rollback();
        console.error('=== LỖI KHI SAVE TRANSACTION ===', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
};

exports.remove = async (req, res) => {
    const reference  = req.params.reference;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [trans] = await connection.query('SELECT * FROM transactions WHERE reference = ?', [reference]);
        for (const t of trans) {
            await connection.query(
                'UPDATE products SET stock_count = stock_count - ? WHERE id = ?',
                [t.quantity, t.product_id]
            );
        }
        await connection.query('DELETE FROM transactions WHERE reference = ?', [reference]);
        await connection.commit();
        res.json({ message: 'Xóa giao dịch thành công' });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
};
