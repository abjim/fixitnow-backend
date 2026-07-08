import AppError from '../../errors/AppError';
import catchAsync from '../../utils/catchAsync';
import pick from '../../utils/pick';
import sendResponse from '../../utils/sendResponse';
import { PaymentServices } from './payment.service';

const createPayment = catchAsync(async (req, res) => {
  const result = await PaymentServices.createPayment(req.user.userId, req.body);

  sendResponse(res, {
    statusCode: 201,
    message: 'Payment session created successfully',
    data: result,
  });
});

const confirmPayment = catchAsync(async (req, res) => {
  const result = await PaymentServices.confirmPayment(
    req.body,
    req.user.userId,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Payment confirmed successfully',
    data: result,
  });
});

const getPayments = catchAsync(async (req, res) => {
  const filters = pick(req.query, ['status', 'provider']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await PaymentServices.getPayments(req.user, filters, options);

  sendResponse(res, {
    statusCode: 200,
    message: 'Payments retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getSinglePayment = catchAsync(async (req, res) => {
  const result = await PaymentServices.getSinglePayment(req.user, req.params.id);

  sendResponse(res, {
    statusCode: 200,
    message: 'Payment retrieved successfully',
    data: result,
  });
});

const stripeWebhook = catchAsync(async (req, res) => {
  const signature = req.headers['stripe-signature'] as string;

  if (!signature) {
    throw new AppError(400, 'stripe-signature header is missing');
  }

  const result = await PaymentServices.handleStripeWebhook(
    req.body as Buffer,
    signature,
  );

  res.status(200).json(result);
});

// no frontend in this project, so after payment the gateway
// callbacks just show the result as json

const stripeSuccess = catchAsync(async (req, res) => {
  const transactionId = req.query.transactionId as string;

  const result = await PaymentServices.confirmPayment({ transactionId });

  sendResponse(res, {
    statusCode: 200,
    message: 'Payment successful',
    data: result,
  });
});

const stripeCancel = catchAsync(async (req) => {
  const transactionId = req.query.transactionId as string;

  await PaymentServices.markPaymentAsFailed(
    transactionId,
    'Customer cancelled the payment',
  );

  throw new AppError(400, 'Payment cancelled');
});

const sslSuccess = catchAsync(async (req, res) => {
  const transactionId = (req.body?.tran_id || req.query?.tran_id) as string;
  const valId = (req.body?.val_id || req.query?.val_id) as string;
  console.log('ssl success:', transactionId);

  const result = await PaymentServices.confirmPayment({ transactionId, valId });

  sendResponse(res, {
    statusCode: 200,
    message: 'Payment successful',
    data: result,
  });
});

const sslFail = catchAsync(async (req) => {
  const transactionId = (req.body?.tran_id || req.query?.tran_id) as string;

  await PaymentServices.markPaymentAsFailed(transactionId, 'Payment failed');

  throw new AppError(400, 'Payment failed');
});

const sslCancel = catchAsync(async (req) => {
  const transactionId = (req.body?.tran_id || req.query?.tran_id) as string;

  await PaymentServices.markPaymentAsFailed(
    transactionId,
    'Customer cancelled the payment',
  );

  throw new AppError(400, 'Payment cancelled');
});

// sslcommerz ipn (server to server)
const sslIpn = catchAsync(async (req, res) => {
  const transactionId = req.body?.tran_id as string;
  const valId = req.body?.val_id as string;

  await PaymentServices.confirmPayment({ transactionId, valId });

  res.status(200).json({ success: true, message: 'IPN received' });
});

export const PaymentControllers = {
  createPayment,
  confirmPayment,
  getPayments,
  getSinglePayment,
  stripeWebhook,
  stripeSuccess,
  stripeCancel,
  sslSuccess,
  sslFail,
  sslCancel,
  sslIpn,
};
