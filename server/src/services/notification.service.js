const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');

/**
 * Get notifications for a user's role, paginated.
 */
const getNotifications = async (role, query) => {
  const { page, limit, skip, getMeta } = paginate(query);

  const filter = { recipientRole: role };

  if (query.isRead !== undefined && query.isRead !== '') {
    filter.isRead = query.isRead === 'true' || query.isRead === true;
  }

  const [notifications, totalItems] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
  ]);

  return { notifications, pagination: getMeta(totalItems) };
};

/**
 * Mark a single notification as read.
 */
const markAsRead = async (id) => {
  const notification = await Notification.findById(id);
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  notification.isRead = true;
  await notification.save();

  return notification;
};

/**
 * Mark all notifications for a role as read.
 */
const markAllAsRead = async (role) => {
  await Notification.updateMany(
    { recipientRole: role, isRead: false },
    { isRead: true }
  );
  return { message: 'All notifications marked as read.' };
};

/**
 * Create a new notification.
 */
const createNotification = async (data) => {
  const notification = await Notification.create(data);
  return notification;
};

/**
 * Get count of unread notifications for a role.
 */
const getUnreadCount = async (role) => {
  const count = await Notification.countDocuments({
    recipientRole: role,
    isRead: false,
  });
  return count;
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  createNotification,
  getUnreadCount,
};
