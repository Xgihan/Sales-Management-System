const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createProductSchema, updateProductSchema } = require('../validators/product.validator');
const { uploadProductImage } = require('../middlewares/upload');
const { USER_ROLES } = require('../constants');

router.use(protect);

router.get('/', productController.getProducts);
router.get('/low-stock', productController.getLowStock);
router.get('/:id', productController.getProduct);
router.post('/', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), uploadProductImage, validate(createProductSchema), productController.createProduct);
router.put('/:id', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), uploadProductImage, validate(updateProductSchema), productController.updateProduct);
router.patch('/:id/status', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), productController.toggleStatus);

module.exports = router;
