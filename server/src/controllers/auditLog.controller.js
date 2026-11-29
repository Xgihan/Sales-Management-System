const auditLogService = require('../services/auditLog.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getLogs = catchAsync(async (req, res) => {
  const result = await auditLogService.getLogs(req.query);
  return ApiResponse.success(res, 'Audit logs retrieved.', result);
});

module.exports = {
  getLogs,
};
