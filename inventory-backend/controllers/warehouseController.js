const db = require('../config/db');

exports.getAll = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT w.id, w.code, w.name, w.location, w.status, w.manager_id,
                   u.full_name AS manager_name, w.created_at
            FROM warehouses w
            LEFT JOIN users u ON w.manager_id = u.id
            ORDER BY w.created_at DESC
        `);
        const formatted = rows.map(w => ({
            db_id:      w.id,
            id:         w.code,
            code:       w.code,
            name:       w.name,
            address:    w.location,
            manager:    w.manager_name || 'Chưa phân bổ',
            manager_id: w.manager_id,
            status:     w.status === 'INACTIVE' ? 'Ngừng hoạt động' : 'Hoạt động',
            type:       'warehouse',
        }));
        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: 'Lỗi server' });
    }
};

exports.create = async (req, res) => {
    const { code, name, location, manager_id } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO warehouses (code, name, location, manager_id) VALUES (?, ?, ?, ?)',
            [code, name, location, manager_id || null]
        );
        res.status(201).json({ id: result.insertId, message: 'Thêm kho thành công!' });
    } catch (err) {
        console.error('Lỗi khi thêm kho:', err);
        res.status(500).json({ error: 'Lỗi server' });
    }
};

exports.update = async (req, res) => {
    const { name, location, manager_id, status } = req.body;
    try {
        const dbStatus = status === 'Ngừng hoạt động' ? 'INACTIVE' : 'ACTIVE';
        await db.query(
            'UPDATE warehouses SET name = ?, location = ?, manager_id = ?, status = ? WHERE id = ?',
            [name, location, manager_id || null, dbStatus, req.params.id]
        );
        res.json({ message: 'Cập nhật kho thành công' });
    } catch (err) {
        res.status(500).json({ error: 'Lỗi server' });
    }
};

exports.patchStatus = async (req, res) => {
    const { status } = req.body;
    const dbStatus = status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';
    try {
        await db.query('UPDATE warehouses SET status = ? WHERE id = ?', [dbStatus, req.params.id]);
        res.json({ message: 'Cập nhật trạng thái thành công' });
    } catch (err) {
        res.status(500).json({ error: 'Lỗi server' });
    }
};

exports.remove = async (req, res) => {
    try {
        await db.query('DELETE FROM warehouses WHERE id = ?', [req.params.id]);
        res.json({ message: 'Xóa kho thành công' });
    } catch (err) {
        res.status(500).json({ error: 'Lỗi server' });
    }
};
