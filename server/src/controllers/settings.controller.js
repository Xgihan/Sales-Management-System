const settingsService = require('../services/settings.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

const getSettings = catchAsync(async (req, res) => {
  const settings = await settingsService.getSettings();
  return ApiResponse.success(res, 'Settings retrieved.', settings);
});

const updateSettings = catchAsync(async (req, res) => {
  // If a logo was uploaded, add the path to the data
  if (req.file) {
    req.body.logo = `/uploads/${req.file.filename}`;
  }
  const settings = await settingsService.updateSettings(req.body);
  return ApiResponse.success(res, 'Settings updated successfully.', settings);
});

module.exports = {
  getSettings,
  updateSettings,
};
