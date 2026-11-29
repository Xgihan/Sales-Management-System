const userService = require('../services/user.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getUsers = catchAsync(async (req, res) => {
  const result = await userService.getUsers(req.query);
  return ApiResponse.success(res, 'Users retrieved successfully.', result);
});

const getUser = catchAsync(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return ApiResponse.success(res, 'User retrieved successfully.', user);
});

const createUser = catchAsync(async (req, res) => {
  const user = await userService.createUser(req.body);
  return ApiResponse.created(res, 'User created successfully.', user);
});

const updateUser = catchAsync(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);
  return ApiResponse.success(res, 'User updated successfully.', user);
});

const toggleStatus = catchAsync(async (req, res) => {
  const user = await userService.toggleUserStatus(req.params.id);
  const statusText = user.isActive ? 'activated' : 'deactivated';
  return ApiResponse.success(res, `User ${statusText} successfully.`, user);
});

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  toggleStatus,
};
