const express = require('express');
const router = express.Router();
const auditLogController = require('../controllers/auditLog.controller');
const { protect, authorize } = require('../middlewares/auth');
const { USER_ROLES } = require('../constants');

router.use(protect);
router.use(authorize(USER_ROLES.ADMIN));

router.get('/', auditLogController.getLogs);

module.exports = router;
