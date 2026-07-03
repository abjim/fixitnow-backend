import { z } from 'zod';

const updateProfileValidationSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').optional(),
  phone: z
    .string()
    .regex(/^01[3-9]\d{8}$/, 'Invalid phone number')
    .optional(),
  address: z.string().optional(),
});

const updateUserStatusValidationSchema = z.object({
  status: z.enum(['ACTIVE', 'BANNED'], {
    error: 'Status must be ACTIVE or BANNED',
  }),
});

export const UserValidations = {
  updateProfileValidationSchema,
  updateUserStatusValidationSchema,
};
