const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../constants');

const refundItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    sku: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const refundSchema = new mongoose.Schema({
  sale: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sale',
    required: true,
  },
  items: {
    type: [refundItemSchema],
    required: true,
    validate: [arr => arr.length > 0, 'At least one refund item is required'],
  },
  refundAmount: {
    type: Number,
    required: true,
    min: 0.01,
  },
  reason: {
    type: String,
    required: [true, 'Refund reason is required'],
    trim: true,
  },
  refundMethod: {
    type: String,
    enum: Object.values(PAYMENT_METHODS),
    required: true,
  },
  restockItems: {
    type: Boolean,
    default: false,
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Indexes
refundSchema.index({ sale: 1 });
refundSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Refund', refundSchema);
