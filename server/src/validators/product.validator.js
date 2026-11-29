const { z } = require('zod');

const createProductSchema = z.object({
  name: z
    .string({ required_error: 'Product name is required' })
    .min(1, 'Product name is required')
    .max(200, 'Product name cannot exceed 200 characters')
    .trim(),
  sku: z
    .string({ required_error: 'SKU is required' })
    .min(1, 'SKU is required')
    .trim()
    .toUpperCase(),
  description: z.string().max(1000, 'Description cannot exceed 1000 characters').trim().optional(),
  category: z.string({ required_error: 'Category is required' }).min(1, 'Category is required'),
  costPrice: z
    .coerce.number({ required_error: 'Cost price is required' })
    .min(0, 'Cost price cannot be negative'),
  sellingPrice: z
    .coerce.number({ required_error: 'Selling price is required' })
    .min(0.01, 'Selling price must be at least 0.01'),
  stockQuantity: z.coerce.number().min(0, 'Stock quantity cannot be negative').optional(),
  reorderLevel: z.coerce.number().min(0, 'Reorder level cannot be negative').optional(),
  isActive: z.boolean().optional(),
});

const updateProductSchema = z.object({
  name: z.string().min(1).max(200).trim().optional(),
  sku: z.string().min(1).trim().toUpperCase().optional(),
  description: z.string().max(1000).trim().optional(),
  category: z.string().min(1).optional(),
  costPrice: z.coerce.number().min(0, 'Cost price cannot be negative').optional(),
  sellingPrice: z.coerce.number().min(0.01, 'Selling price must be at least 0.01').optional(),
  stockQuantity: z.coerce.number().min(0).optional(),
  reorderLevel: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

module.exports = { createProductSchema, updateProductSchema };
