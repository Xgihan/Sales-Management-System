const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settings.controller');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { updateSettingsSchema } = require('../validators/settings.validator');
const { uploadLogo } = require('../middlewares/upload');
const { USER_ROLES } = require('../constants');

router.use(protect);

router.get('/', settingsController.getSettings);
router.put('/', authorize(USER_ROLES.ADMIN), uploadLogo, validate(updateSettingsSchema), settingsController.updateSettings);

module.exports = router;
