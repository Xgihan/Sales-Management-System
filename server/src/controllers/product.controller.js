const productService = require('../services/product.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getProducts = catchAsync(async (req, res) => {
  const result = await productService.getProducts(req.query);
  return ApiResponse.success(res, 'Products retrieved successfully.', result);
});

const getProduct = catchAsync(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  return ApiResponse.success(res, 'Product retrieved successfully.', product);
});

const createProduct = catchAsync(async (req, res) => {
  // If an image was uploaded, add the path to the data
  if (req.file) {
    req.body.image = `/uploads/${req.file.filename}`;
  }
  const product = await productService.createProduct(req.body);
  return ApiResponse.created(res, 'Product created successfully.', product);
});

const updateProduct = catchAsync(async (req, res) => {
  if (req.file) {
    req.body.image = `/uploads/${req.file.filename}`;
  }
  const product = await productService.updateProduct(req.params.id, req.body);
  return ApiResponse.success(res, 'Product updated successfully.', product);
});

const toggleStatus = catchAsync(async (req, res) => {
  const product = await productService.toggleProductStatus(req.params.id);
  const statusText = product.isActive ? 'activated' : 'deactivated';
  return ApiResponse.success(res, `Product ${statusText} successfully.`, product);
});

const getLowStock = catchAsync(async (req, res) => {
  const products = await productService.getLowStockProducts();
  return ApiResponse.success(res, 'Low stock products retrieved.', products);
});

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  toggleStatus,
  getLowStock,
};
