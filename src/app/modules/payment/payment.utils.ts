import crypto from 'crypto';

// ex: FIX-1751600000000-4A9C21
export const generateTransactionId = () => {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();

  return `FIX-${Date.now()}-${random}`;
};
