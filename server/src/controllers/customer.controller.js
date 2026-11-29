const customerService = require('../services/customer.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getCustomers = catchAsync(async (req, res) => {
  const result = await customerService.getCustomers(req.query);
  return ApiResponse.success(res, 'Customers retrieved successfully.', result);
});

const getCustomer = catchAsync(async (req, res) => {
  const customer = await customerService.getCustomerById(req.params.id);
  return ApiResponse.success(res, 'Customer retrieved successfully.', customer);
});

const createCustomer = catchAsync(async (req, res) => {
  const customer = await customerService.createCustomer(req.body);
  return ApiResponse.created(res, 'Customer created successfully.', customer);
});

const updateCustomer = catchAsync(async (req, res) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body);
  return ApiResponse.success(res, 'Customer updated successfully.', customer);
});

const getCustomerPurchases = catchAsync(async (req, res) => {
  const result = await customerService.getCustomerPurchases(req.params.id, req.query);
  return ApiResponse.success(res, 'Customer purchases retrieved successfully.', result);
});

module.exports = {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  getCustomerPurchases,
};
