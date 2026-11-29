const test = require('node:test');
const assert = require('node:assert/strict');
const { USER_ROLES, SALE_STATUS, PAYMENT_METHODS, STOCK_MOVEMENT_TYPES } = require('../src/constants');

test('Business Rules and Constants Integrity', async (t) => {
  await t.test('Three user roles are defined properly', () => {
    assert.equal(USER_ROLES.ADMIN, 'admin');
    assert.equal(USER_ROLES.MANAGER, 'manager');
    assert.equal(USER_ROLES.SALES_STAFF, 'sales_staff');
  });

  await t.test('Sale statuses reflect lifecycle states', () => {
    assert.equal(SALE_STATUS.COMPLETED, 'completed');
    assert.equal(SALE_STATUS.CANCELLED, 'cancelled');
    assert.equal(SALE_STATUS.PARTIALLY_REFUNDED, 'partially_refunded');
    assert.equal(SALE_STATUS.REFUNDED, 'refunded');
  });

  await t.test('Supported payment methods match requirements', () => {
    assert.ok(Object.values(PAYMENT_METHODS).includes('cash'));
    assert.ok(Object.values(PAYMENT_METHODS).includes('card'));
    assert.ok(Object.values(PAYMENT_METHODS).includes('bank_transfer'));
  });

  await t.test('Stock movement types record all inventory events', () => {
    assert.equal(STOCK_MOVEMENT_TYPES.STOCK_IN, 'stock_in');
    assert.equal(STOCK_MOVEMENT_TYPES.SALE_DEDUCTION, 'sale_deduction');
    assert.equal(STOCK_MOVEMENT_TYPES.SALE_CANCELLATION, 'sale_cancellation');
    assert.equal(STOCK_MOVEMENT_TYPES.CUSTOMER_RETURN, 'customer_return');
    assert.equal(STOCK_MOVEMENT_TYPES.MANUAL_ADJUSTMENT, 'manual_adjustment');
  });
});
