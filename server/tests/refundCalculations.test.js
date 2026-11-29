const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateRefundLineAmount } = require('../src/utils/refundCalculations');

test('refund amounts include the allocated sale discount and tax', () => {
  const sale = {
    subtotal: 300,
    totalAmount: 297,
    items: [
      { lineTotal: 100, quantity: 1 },
      { lineTotal: 200, quantity: 1 },
    ],
  };

  const firstItemRefund = calculateRefundLineAmount(sale, 0, 0, 1);
  const secondItemRefund = calculateRefundLineAmount(sale, 1, 0, 1);

  assert.equal(firstItemRefund, 99);
  assert.equal(secondItemRefund, 198);
  assert.equal(firstItemRefund + secondItemRefund, sale.totalAmount);
});

test('partial refunds allocate rounding cents so the final refund equals the item total', () => {
  const sale = {
    subtotal: 100,
    totalAmount: 10.01,
    items: [{ lineTotal: 100, quantity: 3 }],
  };

  const firstRefund = calculateRefundLineAmount(sale, 0, 0, 1);
  const secondRefund = calculateRefundLineAmount(sale, 0, 1, 1);
  const finalRefund = calculateRefundLineAmount(sale, 0, 2, 1);

  assert.equal(firstRefund + secondRefund + finalRefund, sale.totalAmount);
});
