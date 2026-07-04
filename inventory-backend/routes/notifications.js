const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/notificationController');

// Route cụ thể phải đặt TRƯỚC route có params (:id)
router.get('/unread-count',   controller.getUnreadCount);
router.patch('/mark-all-read',controller.markAllRead);
router.delete('/clear-all',   controller.clearAll);

router.get('/',     controller.getByUser);
router.post('/',    controller.create);
router.patch('/:id/read', controller.markRead);
router.delete('/:id',     controller.remove);

module.exports = router;
