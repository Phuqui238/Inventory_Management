const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/warehouseController');

router.get('/',              controller.getAll);
router.post('/',             controller.create);
router.put('/:id',           controller.update);
router.patch('/:id/status',  controller.patchStatus);
router.delete('/:id',        controller.remove);

module.exports = router;
