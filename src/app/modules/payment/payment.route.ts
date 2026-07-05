import { UserRole } from '@prisma/client';
import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { PaymentControllers } from './payment.controller';
import { PaymentValidations } from './payment.validation';

const router = Router();

// raw body for this route is set in app.ts
router.post('/webhook/stripe', PaymentControllers.stripeWebhook);

// payment gateway callbacks (no auth)
router.get('/stripe/success', PaymentControllers.stripeSuccess);
router.get('/stripe/cancel', PaymentControllers.stripeCancel);

router
  .route('/ssl/success')
  .get(PaymentControllers.sslSuccess)
  .post(PaymentControllers.sslSuccess);

router
  .route('/ssl/fail')
  .get(PaymentControllers.sslFail)
  .post(PaymentControllers.sslFail);

router
  .route('/ssl/cancel')
  .get(PaymentControllers.sslCancel)
  .post(PaymentControllers.sslCancel);

router.post('/ssl/ipn', PaymentControllers.sslIpn);

router.post(
  '/create',
  auth(UserRole.CUSTOMER),
  validateRequest(PaymentValidations.createPaymentValidationSchema),
  PaymentControllers.createPayment,
);

router.post(
  '/confirm',
  auth(UserRole.CUSTOMER),
  validateRequest(PaymentValidations.confirmPaymentValidationSchema),
  PaymentControllers.confirmPayment,
);

router.get(
  '/',
  auth(UserRole.CUSTOMER, UserRole.ADMIN),
  PaymentControllers.getPayments,
);

router.get(
  '/:id',
  auth(UserRole.CUSTOMER, UserRole.ADMIN),
  PaymentControllers.getSinglePayment,
);

export const PaymentRoutes = router;
