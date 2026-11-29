const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventory.controller');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { stockInSchema, adjustStockSchema } = require('../validators/inventory.validator');
const { USER_ROLES } = require('../constants');

router.use(protect);

router.get('/', inventoryController.getInventory);
router.get('/movements', inventoryController.getMovements);
router.post('/stock-in', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), validate(stockInSchema), inventoryController.stockIn);
router.post('/adjust', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), validate(adjustStockSchema), inventoryController.adjustStock);

module.exports = router;
