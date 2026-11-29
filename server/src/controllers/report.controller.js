const reportService = require('../services/report.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getSalesReport = catchAsync(async (req, res) => {
  const filters = {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    saleStatus: req.query.saleStatus,
    paymentMethod: req.query.paymentMethod,
    groupBy: req.query.groupBy,
  };
  const report = await reportService.getSalesReport(filters);
  return ApiResponse.success(res, 'Sales report generated.', report);
});

const getInventoryReport = catchAsync(async (req, res) => {
  const report = await reportService.getInventoryReport();
  return ApiResponse.success(res, 'Inventory report generated.', report);
});

const getProfitReport = catchAsync(async (req, res) => {
  const filters = {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };
  const report = await reportService.getProfitReport(filters);
  return ApiResponse.success(res, 'Profit report generated.', report);
});

module.exports = {
  getSalesReport,
  getInventoryReport,
  getProfitReport,
};
