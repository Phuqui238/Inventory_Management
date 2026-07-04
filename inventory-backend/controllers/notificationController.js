const db = require('../config/db');

exports.getByUser = async (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });
    try {
        const [notifications] = await db.query(
            'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
            [user_id]
        );
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getUnreadCount = async (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });
    try {
        const [[result]] = await db.query(
            'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
            [user_id]
        );
        res.json({ count: result.count || 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.markRead = async (req, res) => {
    try {
        await db.query('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
        res.json({ message: 'Notification marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.markAllRead = async (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });
    try {
        await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [user_id]);
        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.create = async (req, res) => {
    const { user_id, title, message, type, reference_id, reference } = req.body;
    if (!user_id || !title || !message) {
        return res.status(400).json({ error: 'user_id, title, and message are required' });
    }
    try {
        const [result] = await db.query(
            'INSERT INTO notifications (user_id, title, message, type, reference, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, NOW())',
            [user_id, title, message, type || 'SYSTEM', reference || reference_id || null]
        );
        res.status(201).json({ id: result.insertId, message: 'Notification created' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.remove = async (req, res) => {
    try {
        await db.query('DELETE FROM notifications WHERE id = ?', [req.params.id]);
        res.json({ message: 'Notification deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.clearAll = async (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });
    try {
        await db.query('DELETE FROM notifications WHERE user_id = ?', [user_id]);
        res.json({ message: 'All notifications cleared' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
