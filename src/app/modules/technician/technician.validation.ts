import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const updateProfileValidationSchema = z.object({
  bio: z.string().max(500).optional(),
  experienceYears: z
    .number()
    .int()
    .min(0, 'Experience can not be negative')
    .optional(),
  hourlyRate: z.number().min(0, 'Hourly rate can not be negative').optional(),
  city: z.string().min(2).optional(),
  serviceArea: z.string().optional(),
  skills: z.array(z.string()).optional(),
  isAvailable: z.boolean().optional(),
});

const availabilitySlotSchema = z
  .object({
    dayOfWeek: z
      .number({ error: 'dayOfWeek is required' })
      .int()
      .min(0, 'dayOfWeek must be 0 to 6')
      .max(6, 'dayOfWeek must be 0 to 6'),
    startTime: z
      .string({ error: 'startTime is required' })
      .regex(timeRegex, 'startTime must be HH:MM format'),
    endTime: z
      .string({ error: 'endTime is required' })
      .regex(timeRegex, 'endTime must be HH:MM format'),
  })
  .refine((slot) => slot.startTime < slot.endTime, {
    message: 'endTime must be after startTime',
    path: ['endTime'],
  });

const updateAvailabilityValidationSchema = z.object({
  slots: z.array(availabilitySlotSchema).min(1, 'At least one slot is required'),
});

export const TechnicianValidations = {
  updateProfileValidationSchema,
  updateAvailabilityValidationSchema,
};
