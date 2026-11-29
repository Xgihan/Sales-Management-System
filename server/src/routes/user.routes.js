const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createUserSchema, updateUserSchema } = require('../validators/user.validator');
const { USER_ROLES } = require('../constants');

router.use(protect);

router.get('/', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), userController.getUsers);
router.post('/', authorize(USER_ROLES.ADMIN), validate(createUserSchema), userController.createUser);
router.get('/:id', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), userController.getUser);
router.put('/:id', authorize(USER_ROLES.ADMIN), validate(updateUserSchema), userController.updateUser);
router.patch('/:id/status', authorize(USER_ROLES.ADMIN), userController.toggleStatus);

module.exports = router;
