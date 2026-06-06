const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Lấy danh sách thông báo của user
router.get('/', async (req, res) => {
    const { user_id } = req.query;
    
    if (!user_id) {
        return res.status(400).json({ error: 'user_id is required' });
    }

    try {
        const query = `
            SELECT * FROM notifications 
            WHERE user_id = ? 
            ORDER BY created_at DESC 
            LIMIT 50
        `;
        const [notifications] = await db.query(query, [user_id]);
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Lấy số thông báo chưa đọc
router.get('/unread-count', async (req, res) => {
    const { user_id } = req.query;

    if (!user_id) {
        return res.status(400).json({ error: 'user_id is required' });
    }

    try {
        const query = 'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0';
        const [[result]] = await db.query(query, [user_id]);
        res.json({ count: result.count || 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Đánh dấu thông báo là đã đọc
router.patch('/:id/read', async (req, res) => {
    const { id } = req.params;

    try {
        const query = 'UPDATE notifications SET is_read = 1 WHERE id = ?';
        await db.query(query, [id]);
        res.json({ message: 'Notification marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Đánh dấu tất cả thông báo là đã đọc
router.patch('/mark-all-read', async (req, res) => {
    const { user_id } = req.query;

    if (!user_id) {
        return res.status(400).json({ error: 'user_id is required' });
    }

    try {
        const query = 'UPDATE notifications SET is_read = 1 WHERE user_id = ?';
        await db.query(query, [user_id]);
        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Xóa một thông báo
router.delete('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const query = 'DELETE FROM notifications WHERE id = ?';
        await db.query(query, [id]);
        res.json({ message: 'Notification deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Xóa tất cả thông báo của user
router.delete('/clear-all', async (req, res) => {
    const { user_id } = req.query;

    if (!user_id) {
        return res.status(400).json({ error: 'user_id is required' });
    }

    try {
        const query = 'DELETE FROM notifications WHERE user_id = ?';
        await db.query(query, [user_id]);
        res.json({ message: 'All notifications cleared' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Tạo thông báo mới (được gọi từ các route khác khi có sự kiện)
router.post('/', async (req, res) => {
    const { user_id, title, message, type, reference_id, reference } = req.body;

    if (!user_id || !title || !message) {
        return res.status(400).json({ error: 'user_id, title, and message are required' });
    }

    try {
        const query = `
            INSERT INTO notifications (user_id, title, message, type, reference, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, 0, NOW())
        `;
        const [result] = await db.query(query, [user_id, title, message, type || 'SYSTEM', reference || reference_id || null]);
        res.status(201).json({ 
            id: result.insertId,
            message: 'Notification created'
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
