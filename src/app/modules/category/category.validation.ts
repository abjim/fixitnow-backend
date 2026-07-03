import { z } from 'zod';

const createCategoryValidationSchema = z.object({
  name: z
    .string({ error: 'Category name is required' })
    .min(2, 'Category name is too short'),
  description: z.string().optional(),
  icon: z.string().optional(),
});

const updateCategoryValidationSchema = z.object({
  name: z.string().min(2, 'Category name is too short').optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const CategoryValidations = {
  createCategoryValidationSchema,
  updateCategoryValidationSchema,
};
