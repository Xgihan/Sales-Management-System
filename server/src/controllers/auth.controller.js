const authService = require('../services/auth.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const ipAddress = req.ip || req.connection.remoteAddress;
  const result = await authService.login(email, password, ipAddress);
  return ApiResponse.success(res, 'Login successful.', result);
});

const getMe = catchAsync(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);
  return ApiResponse.success(res, 'User profile retrieved.', user);
});

const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user._id, currentPassword, newPassword);
  return ApiResponse.success(res, 'Password changed successfully.');
});

const logout = catchAsync(async (req, res) => {
  // JWT is stateless; client should discard the token
  return ApiResponse.success(res, 'Logged out successfully.');
});

module.exports = {
  login,
  getMe,
  changePassword,
  logout,
};
