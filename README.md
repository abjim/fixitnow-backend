# FixItNow Backend (Home Service Booking Marketplace API)

Backend REST API for **FixItNow**, a home service booking marketplace connecting customers with local technicians (plumbers, electricians, cleaners, and appliance specialists). Supports multi-role JWT authentication, service listings, slot-aware booking management, technician dashboards, admin moderation, ratings, and dual payment gateways (**Stripe** and **SSLCommerz**).

<p align="center">
  <img src="./docs/preview.png" alt="FixItNow Backend Swagger API Documentation Screenshot" width="100%" />
</p>

## Live & Relevant Links

- **Live API:** https://fixitnow-backend-two.vercel.app
- **Swagger API Docs:** https://fixitnow-backend-two.vercel.app/api-docs
- **Frontend Live Site:** https://fixitnow-frontend-tau.vercel.app
- **Frontend Repository:** https://github.com/abjim/fixitnow-frontend
- **Postman Collection:** [docs/FixItNow.postman_collection.json](./docs/FixItNow.postman_collection.json)

---

## Main Technologies

- **Runtime & Framework:** Node.js, Express.js (`4.22`), TypeScript (`5.9`, Strict Mode)
- **Database & ORM:** PostgreSQL, Prisma ORM (`@prisma/client` `6.19`)
- **Authentication & Validation:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, Zod (`4.4`)
- **Payments & HTTP:** Stripe SDK (`22.3`), SSLCommerz sandbox/live integration via Axios (`1.18`), CORS
- **API Documentation:** Swagger UI Express (`5.0`)

---

## Main Features

### Customer
- Register, log in, view profile, and change password
- Browse active services and technicians with filtering, search, sorting, and pagination
- Book technicians within available weekly time slots and cancel bookings prior to `IN_PROGRESS`
- Pay accepted bookings online via **SSLCommerz** or **Stripe** (with BDT-to-USD conversion for Stripe)
- Submit ratings and reviews after booking completion

### Technician
- Manage technician profile (bio, skills, experience years, hourly rate, city, service area)
- Configure weekly availability schedules and manage service listings (create, update, delete)
- View incoming bookings and transition booking states (`REQUESTED` -> `ACCEPTED` -> `PAID` -> `IN_PROGRESS` -> `COMPLETED`)

### Admin
- Monitor platform statistics (users, bookings, revenue, booking status counts)
- View all users and ban or unban accounts
- Inspect all bookings and payments and manage service categories (create, update, delete)

---

## Dependencies

### Production Dependencies
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `express` | `^4.22.2` | HTTP server and REST API routing |
| `@prisma/client` | `^6.19.3` | Type-safe PostgreSQL client and relations |
| `zod` | `^4.4.3` | Request schema validation and structured error formatting |
| `stripe` | `^22.3.0` | Stripe checkout and webhook payment verification |
| `axios` | `^1.18.1` | SSLCommerz payment initiation and validation requests |
| `jsonwebtoken` | `^9.0.3` | Access and refresh token authentication |
| `bcryptjs` | `^3.0.3` | Secure password hashing |
| `cookie-parser` | `^1.4.7` | Refresh token cookie handling |
| `cors` | `^2.8.6` | Cross-origin access control |
| `swagger-ui-express` | `^5.0.1` | Interactive OpenAPI 3.0 API Explorer at `/api-docs` |
| `dotenv` | `^17.4.2` | Environment configuration loader |

### Dev Dependencies
| Package | Purpose |
| :--- | :--- |
| `typescript` (`^5.9.3`), `ts-node`, `ts-node-dev`, `@types/*` | TypeScript compilation and hot-reloading dev workflow |
| `prisma` (`^6.19.3`) | Database migrations, client generation, and seeding |
| `eslint` (`^10.6.0`), `@eslint/js`, `typescript-eslint` | Linting and TypeScript static analysis |

---

## Demo Accounts (Seeded Data)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@fixitnow.com` | `Admin@1234` |
| **Customer** | `customer@fixitnow.com` | `Customer@123` |
| **Technician** | `rakib@fixitnow.com` | `Tech@1234` |

> Note: Demo accounts are shared on the live server, so their passwords cannot be changed and they cannot be banned. Register a new account to test account updates.

---

## Booking Lifecycle

`REQUESTED -> ACCEPTED -> PAID -> IN_PROGRESS -> COMPLETED`

- Technicians can decline a booking while `REQUESTED`.
- Customers can cancel a booking before it enters `IN_PROGRESS`.
- Bookings require a future `scheduledAt` timestamp within the technician's availability window (seeded technicians work Saturday to Thursday, 9:00 AM to 6:00 PM Bangladesh time). Conflicts return `409`.

---

## Local Setup Guide

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/abjim/fixitnow-backend.git
   cd fixitnow-backend
   npm install
   ```

2. **Create a `.env` file in the root directory** (refer to `.env.example`):
   ```env
   NODE_ENV=development
   PORT=5000
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
   JWT_ACCESS_SECRET="your_access_secret"
   JWT_ACCESS_EXPIRES_IN=7d
   JWT_REFRESH_SECRET="your_refresh_secret"
   JWT_REFRESH_EXPIRES_IN=30d
   BCRYPT_SALT_ROUNDS=12
   ADMIN_EMAIL=admin@fixitnow.com
   ADMIN_PASSWORD=Admin@1234
   SERVER_URL=http://localhost:5000
   STRIPE_SECRET_KEY=
   STRIPE_WEBHOOK_SECRET=
   STRIPE_CURRENCY=usd
   BDT_TO_USD_RATE=120
   SSL_STORE_ID=
   SSL_STORE_PASSWORD=
   SSL_IS_LIVE=false
   ```

3. **Run migrations, seed data, and start the development server:**
   ```bash
   npx prisma migrate dev
   npm run seed
   npm run dev
   ```
   > Note: `npm run seed` clears existing records before adding demo data.

4. **Build and lint checks:**
   ```bash
   npm run lint
   npm run build
   ```

---

## API Endpoints Overview

Full endpoint specifications are available in [Swagger UI](https://fixitnow-backend-two.vercel.app/api-docs) and [docs/FixItNow.postman_collection.json](./docs/FixItNow.postman_collection.json).

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/change-password`, `PATCH /api/users/profile`
- **Services & Technicians:** `GET /api/categories`, `GET /api/services`, `GET /api/services/:id`, `GET /api/technicians`, `GET /api/technicians/:id`
- **Bookings:** `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/cancel`
- **Payments:** `POST /api/payments/create`, `POST /api/payments/confirm`, `GET /api/payments`, `GET /api/payments/:id`
- **Technician Dashboard:** `GET/PUT /api/technician/profile`, `PUT /api/technician/availability`, `GET/POST /api/technician/services`, `PATCH/DELETE /api/technician/services/:id`, `GET /api/technician/bookings`, `PATCH /api/technician/bookings/:id`
- **Reviews & Admin:** `POST /api/reviews`, `GET /api/reviews/technician/:technicianId`, `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/admin/bookings`, `GET/POST/PATCH/DELETE /api/admin/categories`

## Error Response Format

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
