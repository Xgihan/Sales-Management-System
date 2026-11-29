const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { protect } = require('../middlewares/auth');

router.use(protect);

router.get('/summary', dashboardController.getSummary);
router.get('/sales-chart', dashboardController.getSalesChart);
router.get('/top-products', dashboardController.getTopProducts);

module.exports = router;
