const AuditLog = require('../models/AuditLog');
const paginate = require('../utils/pagination');

/**
 * Get paginated audit logs with filters.
 */
const getLogs = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  if (query.module) {
    filter.module = query.module;
  }

  if (query.action) {
    filter.action = { $regex: query.action, $options: 'i' };
  }

  if (query.user) {
    filter.user = query.user;
  }

  // Date range filter
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      filter.createdAt.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const endDate = new Date(query.endDate);
      endDate.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = endDate;
    }
  }

  const [logs, totalItems] = await Promise.all([
    AuditLog.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return { logs, pagination: getMeta(totalItems) };
};

/**
 * Create a new audit log entry.
 */
const createLog = async (data) => {
  const log = await AuditLog.create(data);
  return log;
};

module.exports = {
  getLogs,
  createLog,
};
