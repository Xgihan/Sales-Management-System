const dashboardService = require('../services/dashboard.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getSummary = catchAsync(async (req, res) => {
  const dateRange = {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };
  const summary = await dashboardService.getSummary(dateRange);
  return ApiResponse.success(res, 'Dashboard summary retrieved.', summary);
});

const getSalesChart = catchAsync(async (req, res) => {
  const period = req.query.period || 'daily';
  const dateRange = {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };
  const data = await dashboardService.getSalesChart(period, dateRange);
  return ApiResponse.success(res, 'Sales chart data retrieved.', data);
});

const getTopProducts = catchAsync(async (req, res) => {
  const limit = req.query.limit || 10;
  const dateRange = {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };
  const data = await dashboardService.getTopProducts(limit, dateRange);
  return ApiResponse.success(res, 'Top products retrieved.', data);
});

module.exports = {
  getSummary,
  getSalesChart,
  getTopProducts,
};
