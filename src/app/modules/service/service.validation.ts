import { z } from 'zod';

const createServiceValidationSchema = z.object({
  title: z
    .string({ error: 'Title is required' })
    .min(3, 'Title must be at least 3 characters'),
  description: z
    .string({ error: 'Description is required' })
    .min(10, 'Description must be at least 10 characters'),
  price: z
    .number({ error: 'Price is required' })
    .positive('Price must be greater than 0'),
  durationMinutes: z.number().int().min(15).max(600).optional(),
  categoryId: z.string({ error: 'categoryId is required' }).uuid(),
});

const updateServiceValidationSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  price: z.number().positive('Price must be greater than 0').optional(),
  durationMinutes: z.number().int().min(15).max(600).optional(),
  categoryId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
});

export const ServiceValidations = {
  createServiceValidationSchema,
  updateServiceValidationSchema,
};
