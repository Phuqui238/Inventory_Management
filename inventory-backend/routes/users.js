const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/userController');

router.get('/',                   controller.getAll);
router.post('/login',             controller.login);
router.post('/',                  controller.create);
router.put('/:id',                controller.update);
router.patch('/:id/role',         controller.patchRole);
router.patch('/:id/status',       controller.patchStatus);
router.delete('/:id',             controller.remove);
router.get('/:id/permissions',    controller.getPermissions);
router.put('/:id/permissions',    controller.updatePermissions);

module.exports = router;
