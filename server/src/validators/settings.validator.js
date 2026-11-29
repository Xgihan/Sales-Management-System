const { z } = require('zod');

const updateSettingsSchema = z.object({
  businessName: z.string().trim().optional(),
  businessAddress: z.string().trim().optional(),
  businessPhone: z.string().trim().optional(),
  businessEmail: z.string().email('Invalid email format').trim().optional().or(z.literal('')),
  currency: z.string().trim().optional(),
  taxEnabled: z.boolean().optional(),
  taxRate: z.number().min(0, 'Tax rate cannot be negative').max(100, 'Tax rate cannot exceed 100').optional(),
  invoicePrefix: z.string().trim().optional(),
  lowStockThreshold: z.number().int().min(0, 'Threshold cannot be negative').optional(),
  maxDiscountPercent: z.number().min(0).max(100, 'Discount cannot exceed 100%').optional(),
});

module.exports = { updateSettingsSchema };
