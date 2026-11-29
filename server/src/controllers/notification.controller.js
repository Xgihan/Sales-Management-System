const notificationService = require('../services/notification.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getNotifications = catchAsync(async (req, res) => {
  const result = await notificationService.getNotifications(req.user.role, req.query);
  return ApiResponse.success(res, 'Notifications retrieved.', result);
});

const markAsRead = catchAsync(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id);
  return ApiResponse.success(res, 'Notification marked as read.', notification);
});

const markAllAsRead = catchAsync(async (req, res) => {
  await notificationService.markAllAsRead(req.user.role);
  return ApiResponse.success(res, 'All notifications marked as read.');
});

const getUnreadCount = catchAsync(async (req, res) => {
  const count = await notificationService.getUnreadCount(req.user.role);
  return ApiResponse.success(res, 'Unread count retrieved.', { count });
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
};
