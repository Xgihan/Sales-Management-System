const { z } = require('zod');

const stockInSchema = z.object({
  productId: z.string({ required_error: 'Product ID is required' }).min(1),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1'),
  reason: z.string().trim().optional(),
});

const adjustStockSchema = z.object({
  productId: z.string({ required_error: 'Product ID is required' }).min(1),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int('Quantity must be a whole number'),
  reason: z
    .string({ required_error: 'Reason is required for stock adjustments' })
    .min(1, 'Reason is required for stock adjustments')
    .trim(),
});

module.exports = { stockInSchema, adjustStockSchema };
