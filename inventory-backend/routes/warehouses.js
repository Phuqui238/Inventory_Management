const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Lấy danh sách tất cả kho hàng
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT w.id, w.code, w.name, w.location, w.status, w.manager_id,
                   u.full_name AS manager_name, w.created_at
            FROM warehouses w
            LEFT JOIN users u ON w.manager_id = u.id
            ORDER BY w.created_at DESC
        `);
        const formatted = rows.map(w => ({
            db_id:   w.id,
            id:      w.code,
            code:    w.code,
            name:    w.name,
            address: w.location,
            manager: w.manager_name || 'Chưa phân bổ',
            manager_id: w.manager_id,
            status:  w.status === 'INACTIVE' ? 'Ngừng hoạt động' : 'Hoạt động',
            type:    'warehouse',
        }));
        res.json(formatted);
    } catch (error) {
        res.status(500).json({ error: 'Lỗi server' });
    }
});

// Thêm kho mới
router.post('/', async (req, res) => {
    try {
        const { code, name, location, manager_id } = req.body;
        const [result] = await db.query(
            'INSERT INTO warehouses (code, name, location, manager_id) VALUES (?, ?, ?, ?)',
            [code, name, location, manager_id || null]
        );
        res.status(201).json({ id: result.insertId, message: 'Thêm kho thành công!' });
    } catch (error) {
        console.error('Lỗi khi thêm kho:', error);
        res.status(500).json({ error: 'Lỗi server' });
    }
});

// Cập nhật thông tin kho
router.put('/:id', async (req, res) => {
    const { name, location, manager_id, status } = req.body;
    try {
        const dbStatus = status === 'Ngừng hoạt động' ? 'INACTIVE' : 'ACTIVE';
        await db.query(
            'UPDATE warehouses SET name = ?, location = ?, manager_id = ?, status = ? WHERE id = ?',
            [name, location, manager_id || null, dbStatus, req.params.id]
        );
        res.json({ message: 'Cập nhật kho thành công' });
    } catch (error) {
        res.status(500).json({ error: 'Lỗi server' });
    }
});

// Đổi trạng thái kho (toggle)
router.patch('/:id/status', async (req, res) => {
    const { status } = req.body;
    const dbStatus = status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';
    try {
        await db.query('UPDATE warehouses SET status = ? WHERE id = ?', [dbStatus, req.params.id]);
        res.json({ message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        res.status(500).json({ error: 'Lỗi server' });
    }
});

// Xóa kho
router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM warehouses WHERE id = ?', [req.params.id]);
        res.json({ message: 'Xóa kho thành công' });
    } catch (error) {
        res.status(500).json({ error: 'Lỗi server' });
    }
});

module.exports = router;