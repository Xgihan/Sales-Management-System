const Settings = require('../models/Settings');
const ApiError = require('./ApiError');

/**
 * Atomically generates the next invoice number using the Settings document.
 * Returns a formatted string like "INV-00001".
 */
const generateInvoiceNumber = async () => {
  // Atomically increment and return the new value
  const settings = await Settings.findOneAndUpdate(
    {},
    { $inc: { nextInvoiceNumber: 1 } },
    { new: false, upsert: true }
  );

  if (!settings) {
    throw new ApiError(500, 'Failed to generate invoice number. Settings not found.');
  }

  const prefix = settings.invoicePrefix || 'INV';
  const number = settings.nextInvoiceNumber || 1;
  const paddedNumber = String(number).padStart(5, '0');

  return `${prefix}-${paddedNumber}`;
};

module.exports = generateInvoiceNumber;
