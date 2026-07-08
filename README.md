# FixItNow Backend

FixItNow is a home service booking platform. Customers can find technicians (plumber, electrician, cleaner etc), book them and pay online. Technicians can add their services and manage their bookings. Admin manages users, bookings and categories.

This is the backend part of the project (Assignment 4).

## Live Link

- Live API: https://fixitnow-backend-two.vercel.app
- API Docs (Swagger): https://fixitnow-backend-two.vercel.app/api-docs
- Postman Collection: [docs/FixItNow.postman_collection.json](./docs/FixItNow.postman_collection.json)

## Admin Credentials

```
Email: admin@fixitnow.com
Password: Admin@1234
```

Other test accounts (from seed data):

| Role | Email | Password |
|------|-------|----------|
| Customer | customer@fixitnow.com | Customer@123 |
| Technician | rakib@fixitnow.com | Tech@1234 |

These demo accounts are shared on the live server, so their password can not be changed and they can not be banned. Register a new user if you want to test those.

## Technologies

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma
- JWT
- Zod
- Stripe & SSLCommerz

## Features

### Customer
- Register and login
- Browse services and technicians with search and filter
- Book a technician
- Pay with SSLCommerz or Stripe (after technician accept the booking)
- Cancel booking
- Give review after the job is completed

### Technician
- Update profile (skills, experience, hourly rate)
- Add, update, delete services
- Set weekly availability
- Accept or decline booking
- Mark booking in progress / completed

### Admin
- See all users and ban/unban them
- See all bookings and payments
- Create, update, delete categories
- Dashboard stats

## Booking Status

REQUESTED → ACCEPTED → PAID → IN_PROGRESS → COMPLETED

Technician can decline a booking when it is REQUESTED. Customer can cancel the booking before it is IN_PROGRESS.

When creating a booking, `scheduledAt` has to be a future date and inside the technician availability. The seed technicians work Saturday to Thursday, 9am to 6pm (Bangladesh time). If you get 409 just try another time.

## Run Locally

```bash
git clone https://github.com/abjim/fixitnow-backend.git
cd fixitnow-backend
npm install
```

Create a `.env` file in the root folder (check `.env.example` for the variables).

```bash
npx prisma migrate dev
npm run seed
npm run dev
```

Note: `npm run seed` deletes all old data before adding the demo data.

## API Endpoints

Full list of endpoints is in the Postman collection. Swagger has the main ones only. Some main endpoints:

**Auth**
- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/auth/me`

**Services & Technicians**
- GET `/api/services`
- GET `/api/technicians`
- GET `/api/technicians/:id`
- GET `/api/categories`

**Bookings**
- POST `/api/bookings`
- GET `/api/bookings`
- PATCH `/api/bookings/:id/cancel`

**Payments**
- POST `/api/payments/create`
- POST `/api/payments/confirm`
- GET `/api/payments`

**Technician**
- PUT `/api/technician/profile`
- PUT `/api/technician/availability`
- POST `/api/technician/services`
- GET `/api/technician/bookings`
- PATCH `/api/technician/bookings/:id`

**Reviews**
- POST `/api/reviews`

**Admin**
- GET `/api/admin/users`
- PATCH `/api/admin/users/:id`
- GET `/api/admin/bookings`
- POST `/api/admin/categories`

In Postman run the login requests first, the tokens are saved automatically. Some ids (categoryId, serviceId, bookingId, transactionId) are also saved when you run the get/create requests.

## Error Response

All errors are sent in this format:

```json
{
  "success": false,
  "message": "Validation failed",
  "errorDetails": [
    {
      "path": "email",
      "message": "Invalid email address"
    }
  ]
}
```

## Payment

Payment can be done only after the technician accepts the booking. Call `/api/payments/create` with `bookingId` and `provider` (`SSLCOMMERZ` or `STRIPE`). It will return a `paymentUrl`, open it in the browser and complete the payment. There is no frontend, so after paying the browser just shows the result as JSON. After the payment is done the booking status becomes `PAID` (check with GET `/api/bookings/:id`).

On the live server I used the SSLCommerz sandbox. Stripe is also added but it needs `STRIPE_SECRET_KEY` in the env to work.

Stripe does not support BDT, so the amount is converted to USD (1 USD = 120 BDT).

## TODO

- Refund when a paid booking is cancelled
- Email notification to technician
