import { Chip } from '@mui/material';
import './StatusBadge.css';

const STATUS_TYPE_MAP = {
  // Success statuses
  active: 'success',
  completed: 'success',
  paid: 'success',
  approved: 'success',
  in_stock: 'success',
  available: 'success',
  enabled: 'success',
  success: 'success',
  delivered: 'success',

  // Warning statuses
  pending: 'warning',
  low_stock: 'warning',
  partially_refunded: 'warning',
  partial: 'warning',
  processing: 'warning',
  warning: 'warning',
  draft: 'warning',
  on_hold: 'warning',

  // Error statuses
  inactive: 'error',
  cancelled: 'error',
  canceled: 'error',
  out_of_stock: 'error',
  failed: 'error',
  rejected: 'error',
  disabled: 'error',
  error: 'error',
  expired: 'error',
  overdue: 'error',

  // Info statuses
  refunded: 'info',
  info: 'info',
  new: 'info',
  shipped: 'info',
  system: 'info',
  stock_in: 'info',
  admin: 'info',
  manager: 'info',
};

const formatStatusLabel = (status) => {
  if (!status) return '-';
  return String(status)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const StatusBadge = ({ status, type, label, size = 'small' }) => {
  const normalizedStatus = status ? String(status).toLowerCase().trim() : '';
  const resolvedType = type || STATUS_TYPE_MAP[normalizedStatus] || 'default';
  const displayLabel = label || formatStatusLabel(status);

  return (
    <Chip
      label={displayLabel}
      size={size}
      className={`status-badge status-badge--${resolvedType}`}
    />
  );
};

export default StatusBadge;
