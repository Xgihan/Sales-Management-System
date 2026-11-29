const roundCurrency = (amount) => Number(Number(amount).toFixed(2));

const getRefundableItemTotal = (sale, itemIndex) => {
  const subtotal = Number(sale.subtotal);
  if (subtotal <= 0) return 0;

  if (itemIndex === sale.items.length - 1) {
    const allocatedBefore = sale.items
      .slice(0, itemIndex)
      .reduce(
        (sum, item) => sum + roundCurrency((sale.totalAmount * item.lineTotal) / subtotal),
        0
      );
    return roundCurrency(sale.totalAmount - allocatedBefore);
  }

  return roundCurrency((sale.totalAmount * sale.items[itemIndex].lineTotal) / subtotal);
};

const calculateRefundLineAmount = (
  sale,
  itemIndex,
  previouslyRefundedQuantity,
  refundQuantity
) => {
  const item = sale.items[itemIndex];
  const itemRefundTotal = getRefundableItemTotal(sale, itemIndex);
  const quantity = item.quantity;
  const refundedBefore = roundCurrency(
    (itemRefundTotal * previouslyRefundedQuantity) / quantity
  );
  const refundedAfter = roundCurrency(
    (itemRefundTotal * (previouslyRefundedQuantity + refundQuantity)) / quantity
  );

  return roundCurrency(refundedAfter - refundedBefore);
};

module.exports = {
  calculateRefundLineAmount,
};
