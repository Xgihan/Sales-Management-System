const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createCategorySchema, updateCategorySchema } = require('../validators/category.validator');
const { USER_ROLES } = require('../constants');

router.use(protect);

router.get('/', categoryController.getCategories);
router.post('/', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), validate(createCategorySchema), categoryController.createCategory);
router.put('/:id', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), validate(updateCategorySchema), categoryController.updateCategory);
router.patch('/:id/status', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), categoryController.toggleStatus);

module.exports = router;
