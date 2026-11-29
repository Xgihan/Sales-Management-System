const Settings = require('../models/Settings');
const ApiError = require('../utils/ApiError');

/**
 * Get the current settings or create default settings.
 */
const getSettings = async () => {
  let settings = await Settings.findOne();

  if (!settings) {
    // Create default settings
    settings = await Settings.create({});
  }

  return settings;
};

/**
 * Update settings.
 */
const updateSettings = async (data) => {
  let settings = await Settings.findOne();

  if (!settings) {
    settings = await Settings.create(data);
  } else {
    Object.assign(settings, data);
    await settings.save();
  }

  return settings;
};

module.exports = {
  getSettings,
  updateSettings,
};
