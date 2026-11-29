const categoryService = require('../services/category.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getCategories = catchAsync(async (req, res) => {
  const result = await categoryService.getCategories(req.query);
  return ApiResponse.success(res, 'Categories retrieved successfully.', result);
});

const createCategory = catchAsync(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  return ApiResponse.created(res, 'Category created successfully.', category);
});

const updateCategory = catchAsync(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  return ApiResponse.success(res, 'Category updated successfully.', category);
});

const toggleStatus = catchAsync(async (req, res) => {
  const category = await categoryService.toggleCategoryStatus(req.params.id);
  const statusText = category.isActive ? 'activated' : 'deactivated';
  return ApiResponse.success(res, `Category ${statusText} successfully.`, category);
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  toggleStatus,
};
