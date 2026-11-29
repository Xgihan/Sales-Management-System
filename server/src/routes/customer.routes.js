const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createCustomerSchema, updateCustomerSchema } = require('../validators/customer.validator');

router.use(protect);

router.get('/', customerController.getCustomers);
router.post('/', validate(createCustomerSchema), customerController.createCustomer);
router.get('/:id', customerController.getCustomer);
router.put('/:id', validate(updateCustomerSchema), customerController.updateCustomer);
router.get('/:id/purchases', customerController.getCustomerPurchases);

module.exports = router;
