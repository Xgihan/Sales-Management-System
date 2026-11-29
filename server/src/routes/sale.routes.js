const express = require('express');
const router = express.Router();
const saleController = require('../controllers/sale.controller');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createSaleSchema, cancelSaleSchema, refundSaleSchema } = require('../validators/sale.validator');
const { USER_ROLES } = require('../constants');

router.use(protect);

router.get('/', saleController.getSales);
router.post('/', validate(createSaleSchema), saleController.createSale);
router.get('/:id', saleController.getSale);
router.get('/:id/invoice', saleController.getInvoice);
router.post('/:id/cancel', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), validate(cancelSaleSchema), saleController.cancelSale);
router.post('/:id/refunds', authorize(USER_ROLES.ADMIN, USER_ROLES.MANAGER), validate(refundSaleSchema), saleController.processRefund);

module.exports = router;
