import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export default {
  node_env: process.env.NODE_ENV,
  port: process.env.PORT || 5000,
  bcrypt_salt_rounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,
  jwt: {
    access_secret: process.env.JWT_ACCESS_SECRET as string,
    access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN || '7d',
    refresh_secret: process.env.JWT_REFRESH_SECRET as string,
    refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  admin: {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
  server_url: process.env.SERVER_URL,
  stripe: {
    secret_key: process.env.STRIPE_SECRET_KEY as string,
    webhook_secret: process.env.STRIPE_WEBHOOK_SECRET as string,
    // stripe dont support BDT so amount is converted to usd
    currency: process.env.STRIPE_CURRENCY || 'usd',
    bdt_to_usd_rate: Number(process.env.BDT_TO_USD_RATE) || 120,
  },
  ssl: {
    store_id: process.env.SSL_STORE_ID as string,
    store_password: process.env.SSL_STORE_PASSWORD as string,
    is_live: process.env.SSL_IS_LIVE === 'true',
  },
};
