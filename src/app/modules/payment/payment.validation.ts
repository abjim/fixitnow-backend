import { z } from 'zod';

const createPaymentValidationSchema = z.object({
  bookingId: z.string({ error: 'bookingId is required' }).uuid('Invalid bookingId'),
  provider: z.enum(['STRIPE', 'SSLCOMMERZ'], {
    error: 'provider must be STRIPE or SSLCOMMERZ',
  }),
});

const confirmPaymentValidationSchema = z.object({
  transactionId: z.string({ error: 'transactionId is required' }),
  valId: z.string().optional(),
});

export const PaymentValidations = {
  createPaymentValidationSchema,
  confirmPaymentValidationSchema,
};
