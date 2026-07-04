const db = require('../config/db');

exports.getAll = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM suppliers');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.create = async (req, res) => {
    const { name, contact_phone, email } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO suppliers (name, contact_phone, email) VALUES (?, ?, ?)',
            [name, contact_phone, email]
        );
        res.status(201).json({ id: result.insertId, name, contact_phone, email });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.update = async (req, res) => {
    const { name, contact_phone, email } = req.body;
    try {
        await db.query(
            'UPDATE suppliers SET name = ?, contact_phone = ?, email = ? WHERE id = ?',
            [name, contact_phone, email, req.params.id]
        );
        res.json({ message: 'Cập nhật thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.remove = async (req, res) => {
    try {
        await db.query('DELETE FROM suppliers WHERE id = ?', [req.params.id]);
        res.json({ message: 'Xóa thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
