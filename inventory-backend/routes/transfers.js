const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/transferController');

router.get('/',            controller.getAll);
router.post('/',           controller.create);
router.put('/:id/status',  controller.updateStatus);
router.delete('/:id',      controller.remove);

module.exports = router;
