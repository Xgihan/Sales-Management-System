const { z } = require('zod');
const { PAYMENT_METHODS } = require('../constants');

const saleItemSchema = z.object({
  product: z.string({ required_error: 'Product ID is required' }).min(1),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1'),
  discount: z.number().min(0, 'Discount cannot be negative').optional(),
});

const createSaleSchema = z.object({
  customer: z.string().min(1).optional().nullable(),
  items: z
    .array(saleItemSchema)
    .min(1, 'At least one item is required'),
  discount: z.number().min(0, 'Discount cannot be negative').optional(),
  paymentMethod: z.enum(Object.values(PAYMENT_METHODS), {
    errorMap: () => ({
      message: `Payment method must be one of: ${Object.values(PAYMENT_METHODS).join(', ')}`,
    }),
  }),
  notes: z.string().trim().optional(),
});

const cancelSaleSchema = z.object({
  reason: z
    .string({ required_error: 'Cancellation reason is required' })
    .min(1, 'Cancellation reason is required')
    .trim(),
});

const refundItemSchema = z.object({
  product: z.string({ required_error: 'Product ID is required' }).min(1),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int()
    .min(1, 'Quantity must be at least 1'),
});

const refundSaleSchema = z.object({
  items: z
    .array(refundItemSchema)
    .min(1, 'At least one refund item is required'),
  reason: z
    .string({ required_error: 'Refund reason is required' })
    .min(1, 'Refund reason is required')
    .trim(),
  refundMethod: z.enum(Object.values(PAYMENT_METHODS), {
    errorMap: () => ({
      message: `Refund method must be one of: ${Object.values(PAYMENT_METHODS).join(', ')}`,
    }),
  }),
  restockItems: z.boolean().optional(),
});

module.exports = { createSaleSchema, cancelSaleSchema, refundSaleSchema };
