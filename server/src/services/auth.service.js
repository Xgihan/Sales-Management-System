const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const config = require('../config');
const { AUDIT_MODULES } = require('../constants');
const auditLogService = require('./auditLog.service');

/**
 * Generate a JWT token for a user.
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

/**
 * Login with email and password.
 */
const login = async (email, password, ipAddress) => {
  // Find user including password field
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Your account has been deactivated. Contact admin.');
  }

  // Compare password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  // Generate token
  const token = generateToken(user._id);

  // Log the login audit
  await auditLogService.createLog({
    user: user._id,
    action: 'LOGIN',
    module: AUDIT_MODULES.AUTH,
    description: `User ${user.email} logged in`,
    ipAddress,
  });

  // Return user without password
  const userObj = user.toJSON();

  return { user: userObj, token };
};

/**
 * Get the currently authenticated user.
 */
const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user;
};

/**
 * Change user password.
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  // Set new password (pre-save hook will hash it)
  user.password = newPassword;
  await user.save();

  return { message: 'Password changed successfully.' };
};

module.exports = {
  login,
  getCurrentUser,
  changePassword,
};
