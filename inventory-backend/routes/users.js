const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Lấy danh sách toàn bộ người dùng 
router.get('/', async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, username, full_name, email, role, status FROM users');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error });
  }
});

// Giả lập API Đăng nhập nhanh
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
      // Trong thực tế sẽ dùng bcrypt.compare(), đây là minh họa cơ bản
      const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
      if (users.length === 0) return res.status(401).json({ message: 'Sai account!' });
      
      const user = users[0];
      // Nếu có bcrypt: const match = await bcrypt.compare(password, user.password_hash);
      
      // Giả sử pass đúng
      res.json({
          message: 'Đăng nhập thành công',
          user: { id: user.id, username: user.username, role: user.role, full_name: user.full_name, email: user.email, status: user.status }
          // Trong thực tế trả về token: token: jwtToken
      });
    } catch (error) {
      res.status(500).json({ message: 'Lỗi server', error });
    }
  });

// Cập nhật thông tin tài khoản
router.put('/:id', async (req, res) => {
  const userId = req.params.id;
  const { full_name, currentPassword, newPassword } = req.body;

  try {
    const [users] = await db.query('SELECT * FROM users WHERE id = ?', [userId]);
    if (users.length === 0) return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    
    const user = users[0];
    
    // Nếu có đổi mật khẩu, kiểm tra mật khẩu hiện tại
    if (newPassword) {
      // Vì data mẫu đang dùng plain text, so sánh trực tiếp
      if (currentPassword !== user.password_hash) {
        return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng!' });
      }
      
      // Update cả tên và mật khẩu
      await db.query('UPDATE users SET full_name = ?, password_hash = ? WHERE id = ?', [full_name, newPassword, userId]);
    } else {
      // Chỉ update tên
      await db.query('UPDATE users SET full_name = ? WHERE id = ?', [full_name, userId]);
    }

    res.json({ message: 'Cập nhật thành công!' });
  } catch (error) {
    console.error('Lỗi khi cập nhật:', error);
    res.status(500).json({ message: 'Lỗi server', error });
  }
});

// Tạo tài khoản nhân viên mới
router.post('/', async (req, res) => {
  const { username, password, full_name, email, role } = req.body;
  if (!username || !password || !full_name) {
    return res.status(400).json({ message: 'Thiếu thông tin bắt buộc' });
  }
  try {
    const [existing] = await db.query('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Tên đăng nhập đã tồn tại' });
    }
    const userRole = role === 'ADMIN' ? 'ADMIN' : 'STAFF';
    const [result] = await db.query(
      'INSERT INTO users (username, password_hash, full_name, email, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      [username, password, full_name, email || null, userRole, 'ACTIVE']
    );
    const newUserId = result.insertId;
    // Seed default permissions
    const modules = ['PRODUCT', 'AUDIT', 'TRANSFER', 'REPORT', 'SETTINGS'];
    const isAdmin = userRole === 'ADMIN';
    await Promise.all(modules.map(m =>
      db.query(
        'INSERT IGNORE INTO user_permissions (user_id, module, can_view, can_create, can_edit, can_delete) VALUES (?, ?, 1, ?, ?, ?)',
        [newUserId, m, isAdmin ? 1 : 0, isAdmin ? 1 : 0, isAdmin ? 1 : 0]
      )
    ));
    res.status(201).json({ message: 'Tạo tài khoản thành công', id: newUserId });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Đổi role
router.patch('/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['ADMIN', 'STAFF'].includes(role)) {
    return res.status(400).json({ message: 'Role không hợp lệ' });
  }
  try {
    await db.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    // Cập nhật permissions mặc định theo role mới
    const isAdmin = role === 'ADMIN';
    const modules = ['PRODUCT', 'AUDIT', 'TRANSFER', 'REPORT', 'SETTINGS'];
    await Promise.all(modules.map(m =>
      db.query(
        `UPDATE user_permissions SET can_create = ?, can_edit = ?, can_delete = ?
         WHERE user_id = ? AND module = ?`,
        [isAdmin ? 1 : 0, isAdmin ? 1 : 0, isAdmin ? 1 : 0, req.params.id, m]
      )
    ));
    res.json({ message: 'Cập nhật role thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Đổi trạng thái active/inactive
router.patch('/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['ACTIVE', 'INACTIVE'].includes(status)) {
    return res.status(400).json({ message: 'Status không hợp lệ' });
  }
  try {
    await db.query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Cập nhật trạng thái thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa tài khoản
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Xóa tài khoản thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy permissions của user
router.get('/:id/permissions', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT module, can_view, can_create, can_edit, can_delete FROM user_permissions WHERE user_id = ?',
      [req.params.id]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật permissions của user
router.put('/:id/permissions', async (req, res) => {
  const { permissions } = req.body; // [{ module, can_view, can_create, can_edit, can_delete }]
  if (!Array.isArray(permissions)) {
    return res.status(400).json({ message: 'Dữ liệu không hợp lệ' });
  }
  try {
    await Promise.all(permissions.map(p =>
      db.query(
        `INSERT INTO user_permissions (user_id, module, can_view, can_create, can_edit, can_delete)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           can_view   = VALUES(can_view),
           can_create = VALUES(can_create),
           can_edit   = VALUES(can_edit),
           can_delete = VALUES(can_delete)`,
        [req.params.id, p.module, p.can_view ? 1 : 0, p.can_create ? 1 : 0, p.can_edit ? 1 : 0, p.can_delete ? 1 : 0]
      )
    ));
    res.json({ message: 'Cập nhật quyền thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;