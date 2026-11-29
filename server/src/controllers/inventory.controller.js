const inventoryService = require('../services/inventory.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getInventory = catchAsync(async (req, res) => {
  const result = await inventoryService.getInventory(req.query);
  return ApiResponse.success(res, 'Inventory retrieved successfully.', result);
});

const stockIn = catchAsync(async (req, res) => {
  const { productId, quantity, reason } = req.body;
  const product = await inventoryService.stockIn(productId, quantity, reason, req.user._id);
  return ApiResponse.success(res, 'Stock added successfully.', product);
});

const adjustStock = catchAsync(async (req, res) => {
  const { productId, quantity, reason } = req.body;
  const product = await inventoryService.adjustStock(productId, quantity, reason, req.user._id);
  return ApiResponse.success(res, 'Stock adjusted successfully.', product);
});

const getMovements = catchAsync(async (req, res) => {
  const result = await inventoryService.getStockMovements(req.query);
  return ApiResponse.success(res, 'Stock movements retrieved successfully.', result);
});

module.exports = {
  getInventory,
  stockIn,
  adjustStock,
  getMovements,
};
