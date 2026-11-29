const mongoose = require('mongoose');
const { STOCK_MOVEMENT_TYPES } = require('../constants');

const stockMovementSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  movementType: {
    type: String,
    enum: Object.values(STOCK_MOVEMENT_TYPES),
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
  },
  previousQuantity: {
    type: Number,
    required: true,
  },
  newQuantity: {
    type: Number,
    required: true,
  },
  reason: {
    type: String,
    trim: true,
  },
  referenceId: {
    type: mongoose.Schema.Types.ObjectId,
  },
  createdBy: {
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
stockMovementSchema.index({ product: 1 });
stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ movementType: 1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
