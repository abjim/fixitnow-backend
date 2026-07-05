import Stripe from 'stripe';
import config from '../../config';
import AppError from '../../errors/AppError';

let stripe: Stripe | null = null;

// not creating stripe at the top of the file because
// server was crashing on start when STRIPE_SECRET_KEY is empty
const getStripe = () => {
  if (!config.stripe.secret_key) {
    throw new AppError(500, 'Stripe key is not configured');
  }

  if (!stripe) {
    stripe = new Stripe(config.stripe.secret_key);
  }

  return stripe;
};

// stripe dont support BDT, converting to usd cents
const convertToStripeAmount = (amount: number) => {
  const usd = amount / config.stripe.bdt_to_usd_rate;

  return Math.max(Math.round(usd * 100), 50); // stripe minimum is 50 cents
};

const createCheckoutSession = async (payload: {
  transactionId: string;
  bookingId: string;
  amount: number;
  serviceTitle: string;
  customerEmail: string;
}) => {
  const session = await getStripe().checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: payload.customerEmail,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: config.stripe.currency,
          unit_amount: convertToStripeAmount(payload.amount),
          product_data: {
            name: payload.serviceTitle,
          },
        },
      },
    ],
    metadata: {
      transactionId: payload.transactionId,
      bookingId: payload.bookingId,
    },
    success_url: `${config.server_url}/api/payments/stripe/success?transactionId=${payload.transactionId}`,
    cancel_url: `${config.server_url}/api/payments/stripe/cancel?transactionId=${payload.transactionId}`,
  });

  return session;
};

const retrieveCheckoutSession = async (sessionId: string) => {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);

  return session;
};

const constructWebhookEvent = (rawBody: Buffer, signature: string) => {
  if (!config.stripe.webhook_secret) {
    throw new AppError(500, 'Stripe webhook secret is not configured');
  }

  try {
    return getStripe().webhooks.constructEvent(
      rawBody,
      signature,
      config.stripe.webhook_secret,
    );
  } catch {
    throw new AppError(400, 'Invalid stripe signature');
  }
};

export const StripeHelper = {
  createCheckoutSession,
  retrieveCheckoutSession,
  constructWebhookEvent,
};
