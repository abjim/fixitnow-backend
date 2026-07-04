import { z } from 'zod';

const createReviewValidationSchema = z.object({
  bookingId: z.string({ error: 'bookingId is required' }).uuid('Invalid bookingId'),
  rating: z
    .number({ error: 'Rating is required' })
    .int()
    .min(1, 'Rating must be between 1 and 5')
    .max(5, 'Rating must be between 1 and 5'),
  comment: z.string().optional(),
});

export const ReviewValidations = {
  createReviewValidationSchema,
};
