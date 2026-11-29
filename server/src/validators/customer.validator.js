const { z } = require('zod');

const addressSchema = z.object({
  street: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  zipCode: z.string().trim().optional(),
}).optional();

const createCustomerSchema = z.object({
  name: z
    .string({ required_error: 'Customer name is required' })
    .min(1, 'Customer name is required')
    .max(100, 'Name cannot exceed 100 characters')
    .trim(),
  email: z.string().email('Invalid email format').trim().toLowerCase().optional(),
  phone: z.string().trim().optional(),
  address: addressSchema,
  isActive: z.boolean().optional(),
});

const updateCustomerSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  email: z.string().email('Invalid email format').trim().toLowerCase().optional().or(z.literal('')),
  phone: z.string().trim().optional(),
  address: addressSchema,
  isActive: z.boolean().optional(),
});

module.exports = { createCustomerSchema, updateCustomerSchema };
