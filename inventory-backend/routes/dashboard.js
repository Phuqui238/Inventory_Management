const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/dashboardController');

router.get('/stats',             controller.getStats);
router.get('/low-stock',         controller.getLowStock);
router.get('/recent-activities', controller.getRecentActivities);
router.get('/chart',             controller.getChart);

module.exports = router;
