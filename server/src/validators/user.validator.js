const { z } = require('zod');
const { USER_ROLES } = require('../constants');

const createUserSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .min(1, 'Name is required')
    .max(100, 'Name cannot exceed 100 characters')
    .trim(),
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email format')
    .trim()
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters'),
  role: z.enum(Object.values(USER_ROLES), {
    errorMap: () => ({ message: `Role must be one of: ${Object.values(USER_ROLES).join(', ')}` }),
  }),
  phone: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

const updateUserSchema = z.object({
  name: z
    .string()
    .min(1, 'Name cannot be empty')
    .max(100, 'Name cannot exceed 100 characters')
    .trim()
    .optional(),
  email: z
    .string()
    .email('Invalid email format')
    .trim()
    .toLowerCase()
    .optional(),
  role: z
    .enum(Object.values(USER_ROLES), {
      errorMap: () => ({ message: `Role must be one of: ${Object.values(USER_ROLES).join(', ')}` }),
    })
    .optional(),
  phone: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

module.exports = { createUserSchema, updateUserSchema };
