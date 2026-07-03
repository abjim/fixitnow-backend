import { z } from 'zod';

const registerValidationSchema = z
  .object({
    name: z
      .string({ error: 'Name is required' })
      .trim()
      .min(3, 'Name must be at least 3 characters'),
    email: z
      .string({ error: 'Email is required' })
      .trim()
      .email('Invalid email address'),
    password: z
      .string({ error: 'Password is required' })
      .min(6, 'Password must be at least 6 characters'),
    phone: z
      .string()
      .regex(/^01[3-9]\d{8}$/, 'Invalid phone number')
      .optional(),
    address: z.string().optional(),
    role: z
      .enum(['CUSTOMER', 'TECHNICIAN'], {
        error: 'Role must be CUSTOMER or TECHNICIAN',
      })
      .default('CUSTOMER'),

    // technician
    city: z.string().trim().min(2).optional(),
    bio: z.string().max(500).optional(),
    experienceYears: z.number().int().min(0).max(60).optional(),
    hourlyRate: z.number().min(0).optional(),
    skills: z.array(z.string()).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'TECHNICIAN' && !data.city) {
      ctx.addIssue({
        code: 'custom',
        path: ['city'],
        message: 'City is required for technician',
      });
    }
  });

const loginValidationSchema = z.object({
  email: z.string({ error: 'Email is required' }).email('Invalid email address'),
  password: z.string({ error: 'Password is required' }),
});

const changePasswordValidationSchema = z.object({
  oldPassword: z.string({ error: 'Old password is required' }),
  newPassword: z
    .string({ error: 'New password is required' })
    .min(6, 'Password must be at least 6 characters'),
});

export const AuthValidations = {
  registerValidationSchema,
  loginValidationSchema,
  changePasswordValidationSchema,
};
