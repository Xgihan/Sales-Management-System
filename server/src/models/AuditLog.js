const mongoose = require('mongoose');
const { AUDIT_MODULES } = require('../constants');

const auditLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    trim: true,
  },
  module: {
    type: String,
    enum: Object.values(AUDIT_MODULES),
    required: true,
  },
  description: {
    type: String,
    trim: true,
  },
  recordId: {
    type: mongoose.Schema.Types.ObjectId,
  },
  ipAddress: {
    type: String,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Indexes
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ module: 1 });
auditLogSchema.index({ user: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
