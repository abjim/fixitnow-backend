import { z } from 'zod';

const createBookingValidationSchema = z.object({
  serviceId: z.string({ error: 'serviceId is required' }).uuid('Invalid serviceId'),
  scheduledAt: z
    .string({ error: 'scheduledAt is required' })
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date')
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      'scheduledAt must be a future date',
    ),
  address: z
    .string({ error: 'Address is required' })
    .min(5, 'Address is too short'),
  note: z.string().max(500).optional(),
});

const cancelBookingValidationSchema = z.object({
  cancelReason: z.string().optional(),
});

const updateBookingStatusValidationSchema = z.object({
  status: z.enum(['ACCEPTED', 'DECLINED', 'IN_PROGRESS', 'COMPLETED'], {
    error: 'Invalid status',
  }),
});

export const BookingValidations = {
  createBookingValidationSchema,
  cancelBookingValidationSchema,
  updateBookingStatusValidationSchema,
};
