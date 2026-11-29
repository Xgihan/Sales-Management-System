const saleService = require('../services/sale.service');
const refundService = require('../services/refund.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getSales = catchAsync(async (req, res) => {
  const result = await saleService.getSales(req.query);
  return ApiResponse.success(res, 'Sales retrieved successfully.', result);
});

const getSale = catchAsync(async (req, res) => {
  const sale = await saleService.getSaleById(req.params.id);
  return ApiResponse.success(res, 'Sale retrieved successfully.', sale);
});

const createSale = catchAsync(async (req, res) => {
  const sale = await saleService.createSale(req.body, req.user._id);
  return ApiResponse.created(res, 'Sale created successfully.', sale);
});

const cancelSale = catchAsync(async (req, res) => {
  const { reason } = req.body;
  const sale = await saleService.cancelSale(req.params.id, reason, req.user._id);
  return ApiResponse.success(res, 'Sale cancelled successfully.', sale);
});

const processRefund = catchAsync(async (req, res) => {
  const refund = await refundService.processRefund(req.params.id, req.body, req.user._id);
  return ApiResponse.created(res, 'Refund processed successfully.', refund);
});

const getInvoice = catchAsync(async (req, res) => {
  const invoice = await saleService.getInvoice(req.params.id);
  return ApiResponse.success(res, 'Invoice retrieved successfully.', invoice);
});

module.exports = {
  getSales,
  getSale,
  createSale,
  cancelSale,
  processRefund,
  getInvoice,
};
