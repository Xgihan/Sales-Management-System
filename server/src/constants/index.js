const USER_ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  SALES_STAFF: 'sales_staff',
};

const SALE_STATUS = {
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  PARTIALLY_REFUNDED: 'partially_refunded',
  REFUNDED: 'refunded',
};

const PAYMENT_METHODS = {
  CASH: 'cash',
  CARD: 'card',
  BANK_TRANSFER: 'bank_transfer',
};

const PAYMENT_STATUS = {
  PAID: 'paid',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
};

const STOCK_MOVEMENT_TYPES = {
  STOCK_IN: 'stock_in',
  SALE_DEDUCTION: 'sale_deduction',
  SALE_CANCELLATION: 'sale_cancellation',
  CUSTOMER_RETURN: 'customer_return',
  MANUAL_ADJUSTMENT: 'manual_adjustment',
};

const NOTIFICATION_TYPES = {
  LOW_STOCK: 'low_stock',
  OUT_OF_STOCK: 'out_of_stock',
  SYSTEM: 'system',
};

const AUDIT_MODULES = {
  AUTH: 'auth',
  USER: 'user',
  PRODUCT: 'product',
  CATEGORY: 'category',
  CUSTOMER: 'customer',
  INVENTORY: 'inventory',
  SALE: 'sale',
  REFUND: 'refund',
  SETTINGS: 'settings',
};

module.exports = {
  USER_ROLES,
  SALE_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  STOCK_MOVEMENT_TYPES,
  NOTIFICATION_TYPES,
  AUDIT_MODULES,
};
