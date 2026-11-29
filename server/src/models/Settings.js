const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  businessName: {
    type: String,
    default: 'My Business',
    trim: true,
  },
  businessAddress: {
    type: String,
    default: '',
    trim: true,
  },
  businessPhone: {
    type: String,
    default: '',
    trim: true,
  },
  businessEmail: {
    type: String,
    default: '',
    trim: true,
  },
  logo: {
    type: String,
    default: '',
  },
  currency: {
    type: String,
    default: 'LKR',
    trim: true,
  },
  taxEnabled: {
    type: Boolean,
    default: true,
  },
  taxRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  invoicePrefix: {
    type: String,
    default: 'INV',
    trim: true,
  },
  nextInvoiceNumber: {
    type: Number,
    default: 1,
    min: 1,
  },
  lowStockThreshold: {
    type: Number,
    default: 10,
    min: 0,
  },
  maxDiscountPercent: {
    type: Number,
    default: 50,
    min: 0,
    max: 100,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Pre-save hook to update timestamp
settingsSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Settings', settingsSchema);
