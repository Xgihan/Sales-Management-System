const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { protect, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../constants');

router.use(protect);
router.use(authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER));

router.get('/sales', reportController.getSalesReport);
router.get('/inventory', reportController.getInventoryReport);
router.get('/profit', reportController.getProfitReport);

module.exports = router;
