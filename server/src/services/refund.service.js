const mongoose = require('mongoose');
const Refund = require('../models/Refund');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const ApiError = require('../utils/ApiError');
const { calculateRefundLineAmount } = require('../utils/refundCalculations');
const auditLogService = require('./auditLog.service');
const {
  SALE_STATUS,
  PAYMENT_STATUS,
  STOCK_MOVEMENT_TYPES,
  AUDIT_MODULES,
} = require('../constants');

/**
 * Process a refund for a sale with transaction support.
 */
const processRefund = async (saleId, data, userId) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const sale = await Sale.findById(saleId).session(session);

    if (!sale) {
      throw new ApiError(404, 'Sale not found.');
    }

    // Only completed or partially refunded sales can be refunded
    if (![SALE_STATUS.COMPLETED, SALE_STATUS.PARTIALLY_REFUNDED].includes(sale.saleStatus)) {
      throw new ApiError(400, `Cannot refund a sale with status "${sale.saleStatus}".`);
    }

    // Get all previous refunds for this sale to track already-refunded quantities
    const previousRefunds = await Refund.find({ sale: saleId }).session(session);

    // Build a map of already refunded quantities per product
    const refundedQuantityMap = {};
    for (const refund of previousRefunds) {
      for (const item of refund.items) {
        const key = item.product.toString();
        refundedQuantityMap[key] = (refundedQuantityMap[key] || 0) + item.quantity;
      }
    }

    // Build refund items and calculate refund amount
    const refundItems = [];
    let calculatedRefundAmount = 0;

    for (const refundItem of data.items) {
      // Find the matching sale item
      const saleItem = sale.items.find(
        (si) => si.product.toString() === refundItem.product
      );

      if (!saleItem) {
        throw new ApiError(400, `Product ${refundItem.product} was not part of this sale.`);
      }

      // Check that refund quantity doesn't exceed purchased minus already refunded
      const alreadyRefunded = refundedQuantityMap[refundItem.product] || 0;
      const refundableQuantity = saleItem.quantity - alreadyRefunded;

      if (refundItem.quantity > refundableQuantity) {
        throw new ApiError(
          400,
          `Cannot refund ${refundItem.quantity} units of "${saleItem.productName}". Only ${refundableQuantity} units are refundable.`
        );
      }

      // Allocate the paid total proportionally, including sale discount and tax.
      const saleItemIndex = sale.items.indexOf(saleItem);
      const lineRefund = calculateRefundLineAmount(
        sale,
        saleItemIndex,
        alreadyRefunded,
        refundItem.quantity
      );
      const effectiveUnitPrice = lineRefund / refundItem.quantity;
      refundedQuantityMap[refundItem.product] = alreadyRefunded + refundItem.quantity;

      refundItems.push({
        product: saleItem.product,
        productName: saleItem.productName,
        sku: saleItem.sku,
        quantity: refundItem.quantity,
        unitPrice: effectiveUnitPrice,
        lineTotal: lineRefund,
      });

      calculatedRefundAmount += lineRefund;
    }

    calculatedRefundAmount = parseFloat(calculatedRefundAmount.toFixed(2));

    // Validate that the total refund doesn't exceed the refundable amount
    const maxRefundable = parseFloat((sale.totalAmount - sale.refundedAmount).toFixed(2));
    if (calculatedRefundAmount > maxRefundable) {
      throw new ApiError(
        400,
        `Refund amount (${calculatedRefundAmount}) exceeds the remaining refundable amount (${maxRefundable}).`
      );
    }

    // Create refund document
    const [refund] = await Refund.create(
      [
        {
          sale: sale._id,
          items: refundItems,
          refundAmount: calculatedRefundAmount,
          reason: data.reason,
          refundMethod: data.refundMethod,
          restockItems: data.restockItems || false,
          processedBy: userId,
        },
      ],
      { session }
    );

    // Update the sale's refunded amount and status
    sale.refundedAmount = parseFloat((sale.refundedAmount + calculatedRefundAmount).toFixed(2));

    // Determine new sale status
    if (sale.refundedAmount >= sale.totalAmount) {
      sale.saleStatus = SALE_STATUS.REFUNDED;
      sale.paymentStatus = PAYMENT_STATUS.REFUNDED;
    } else {
      sale.saleStatus = SALE_STATUS.PARTIALLY_REFUNDED;
      sale.paymentStatus = PAYMENT_STATUS.PARTIALLY_REFUNDED;
    }

    await sale.save({ session });

    // If restockItems is true, restore stock and create stock movements
    if (data.restockItems) {
      for (const item of refundItems) {
        const product = await Product.findById(item.product).session(session);
        if (product) {
          const previousQuantity = product.stockQuantity;
          product.stockQuantity += item.quantity;
          await product.save({ session });

          await StockMovement.create(
            [
              {
                product: product._id,
                movementType: STOCK_MOVEMENT_TYPES.CUSTOMER_RETURN,
                quantity: item.quantity,
                previousQuantity,
                newQuantity: product.stockQuantity,
                reason: `Refund for sale ${sale.invoiceNumber}: ${data.reason}`,
                referenceId: refund._id,
                createdBy: userId,
              },
            ],
            { session }
          );
        }
      }
    }

    await session.commitTransaction();

    // Audit log
    await auditLogService.createLog({
      user: userId,
      action: 'REFUND',
      module: AUDIT_MODULES.REFUND,
      description: `Refund of ${calculatedRefundAmount} processed for sale ${sale.invoiceNumber}. Reason: ${data.reason}`,
      recordId: refund._id,
    });

    return refund;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = {
  processRefund,
};
