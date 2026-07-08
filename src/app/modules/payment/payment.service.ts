import {
  BookingStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import Stripe from 'stripe';
import AppError from '../../errors/AppError';
import { TAuthUser } from '../../interface/common';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';
import { generateTransactionId } from './payment.utils';
import { SslCommerzHelper } from './sslcommerz.helper';
import { StripeHelper } from './stripe.helper';

const paymentInclude = {
  booking: {
    select: {
      id: true,
      status: true,
      scheduledAt: true,
      address: true,
      service: { select: { id: true, title: true } },
      technician: {
        select: { id: true, user: { select: { id: true, name: true } } },
      },
    },
  },
  customer: { select: { id: true, name: true, email: true } },
};

// this is called from confirm api, stripe webhook and ssl callbacks
const markPaymentAsCompleted = async (
  transactionId: string,
  gatewayPaymentId?: string,
) => {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    include: { booking: true },
  });

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  // already done
  if (payment.status === PaymentStatus.COMPLETED) {
    return payment;
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.COMPLETED,
        paidAt: new Date(),
        gatewayPaymentId,
        failReason: null,
      },
    });

    // booking will be PAID only if it is still ACCEPTED
    if (payment.booking.status === BookingStatus.ACCEPTED) {
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: BookingStatus.PAID },
      });
    }

    return updatedPayment;
  });

  return result;
};

const markPaymentAsFailed = async (transactionId: string, reason: string) => {
  const payment = await prisma.payment.findUnique({ where: { transactionId } });

  if (!payment || payment.status === PaymentStatus.COMPLETED) {
    return payment;
  }

  const result = await prisma.payment.update({
    where: { id: payment.id },
    data: { status: PaymentStatus.FAILED, failReason: reason },
  });

  return result;
};

const createPayment = async (
  customerId: string,
  payload: { bookingId: string; provider: PaymentProvider },
) => {
  const booking = await prisma.booking.findUnique({
    where: { id: payload.bookingId },
    include: { service: true, customer: true, payment: true },
  });

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (booking.customerId !== customerId) {
    throw new AppError(403, 'This is not your booking');
  }

  if (booking.status !== BookingStatus.ACCEPTED) {
    throw new AppError(
      400,
      `You can pay only after technician accept the booking. current status: ${booking.status}`,
    );
  }

  if (booking.payment?.status === PaymentStatus.COMPLETED) {
    throw new AppError(409, 'This booking is already paid');
  }

  const transactionId = generateTransactionId();

  // first create the gateway session, then save the payment.
  // before it was saving first, so if stripe failed the old ssl transaction id was lost
  let gatewaySessionId: string | undefined;
  let paymentUrl: string | undefined;

  if (payload.provider === PaymentProvider.STRIPE) {
    const session = await StripeHelper.createCheckoutSession({
      transactionId,
      bookingId: booking.id,
      amount: booking.price,
      serviceTitle: booking.service.title,
      customerEmail: booking.customer.email,
    });

    gatewaySessionId = session.id;
    paymentUrl = session.url ?? undefined;
  } else {
    const session = await SslCommerzHelper.initPayment({
      transactionId,
      amount: booking.price,
      serviceTitle: booking.service.title,
      customerName: booking.customer.name,
      customerEmail: booking.customer.email,
      customerPhone: booking.customer.phone,
      customerAddress: booking.address,
    });

    gatewaySessionId = session.sessionkey;
    paymentUrl = session.GatewayPageURL;
  }

  // one booking has one payment, if customer try again same row is updated
  const payment = await prisma.payment.upsert({
    where: { bookingId: booking.id },
    create: {
      transactionId,
      bookingId: booking.id,
      customerId,
      amount: booking.price,
      provider: payload.provider,
      gatewaySessionId,
    },
    update: {
      transactionId,
      provider: payload.provider,
      status: PaymentStatus.PENDING,
      gatewaySessionId,
      gatewayPaymentId: null,
      failReason: null,
      paidAt: null,
    },
  });

  return {
    paymentId: payment.id,
    transactionId,
    provider: payload.provider,
    amount: booking.price,
    paymentUrl,
  };
};

const confirmPayment = async (
  payload: { transactionId: string; valId?: string },
  customerId?: string, // gateway callbacks dont have customerId
) => {
  const payment = await prisma.payment.findUnique({
    where: { transactionId: payload.transactionId },
  });

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  if (customerId && payment.customerId !== customerId) {
    throw new AppError(403, 'This is not your payment');
  }

  if (payment.status === PaymentStatus.COMPLETED) {
    return payment;
  }

  if (payment.provider === PaymentProvider.STRIPE) {
    if (!payment.gatewaySessionId) {
      throw new AppError(400, 'Stripe session not found for this payment');
    }

    const session = await StripeHelper.retrieveCheckoutSession(
      payment.gatewaySessionId,
    );

    if (session.payment_status !== 'paid') {
      throw new AppError(400, 'Payment is not completed yet');
    }

    return markPaymentAsCompleted(
      payment.transactionId,
      session.payment_intent as string,
    );
  }

  // sslcommerz
  if (!payload.valId) {
    throw new AppError(400, 'valId is required for sslcommerz payment');
  }

  const validation = await SslCommerzHelper.validatePayment(payload.valId);

  if (!SslCommerzHelper.isValidStatus(validation.status)) {
    await markPaymentAsFailed(
      payment.transactionId,
      `SSLCommerz returned ${validation.status}`,
    );

    throw new AppError(400, 'Payment validation failed');
  }

  // val_id must belong to this transaction, otherwise one val_id can be used for other payments
  if (
    validation.tran_id !== payment.transactionId ||
    Number(validation.amount) < payment.amount
  ) {
    throw new AppError(400, 'Payment info does not match');
  }

  return markPaymentAsCompleted(payment.transactionId, validation.bank_tran_id);
};

const handleStripeWebhook = async (rawBody: Buffer, signature: string) => {
  const event = StripeHelper.constructWebhookEvent(rawBody, signature);
  console.log('stripe webhook event:', event.type);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const transactionId = session.metadata?.transactionId;

    if (transactionId) {
      await markPaymentAsCompleted(
        transactionId,
        session.payment_intent as string,
      );
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session;
    const transactionId = session.metadata?.transactionId;

    if (transactionId) {
      await markPaymentAsFailed(transactionId, 'Stripe session expired');
    }
  }

  return { received: true };
};

const getPayments = async (
  user: TAuthUser,
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const status = filters.status as PaymentStatus | undefined;
  const provider = filters.provider as PaymentProvider | undefined;

  // admin will see all payments
  const where: Prisma.PaymentWhereInput =
    user.role === UserRole.ADMIN ? {} : { customerId: user.userId };

  if (status) {
    where.status = status;
  }

  if (provider) {
    where.provider = provider;
  }

  const [data, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: paymentInclude,
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getSinglePayment = async (user: TAuthUser, id: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: paymentInclude,
  });

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  if (user.role !== UserRole.ADMIN && payment.customerId !== user.userId) {
    throw new AppError(403, 'This is not your payment');
  }

  return payment;
};

export const PaymentServices = {
  createPayment,
  confirmPayment,
  handleStripeWebhook,
  markPaymentAsCompleted,
  markPaymentAsFailed,
  getPayments,
  getSinglePayment,
};
