import { Router } from 'express';
import { AdminRoutes } from '../modules/admin/admin.route';
import { AuthRoutes } from '../modules/auth/auth.route';
import {
  BookingRoutes,
  TechnicianBookingRoutes,
} from '../modules/booking/booking.route';
import { CategoryRoutes } from '../modules/category/category.route';
import { PaymentRoutes } from '../modules/payment/payment.route';
import { ReviewRoutes } from '../modules/review/review.route';
import {
  ServiceRoutes,
  TechnicianServiceRoutes,
} from '../modules/service/service.route';
import {
  TechnicianDashboardRoutes,
  TechnicianRoutes,
} from '../modules/technician/technician.route';
import { UserRoutes } from '../modules/user/user.route';

const router = Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: AuthRoutes,
  },
  {
    path: '/users',
    route: UserRoutes,
  },
  {
    path: '/categories',
    route: CategoryRoutes,
  },
  {
    path: '/services',
    route: ServiceRoutes,
  },
  {
    path: '/technicians',
    route: TechnicianRoutes,
  },
  {
    path: '/technician/services',
    route: TechnicianServiceRoutes,
  },
  {
    path: '/technician/bookings',
    route: TechnicianBookingRoutes,
  },
  {
    path: '/technician',
    route: TechnicianDashboardRoutes,
  },
  {
    path: '/bookings',
    route: BookingRoutes,
  },
  {
    path: '/payments',
    route: PaymentRoutes,
  },
  {
    path: '/reviews',
    route: ReviewRoutes,
  },
  {
    path: '/admin',
    route: AdminRoutes,
  },
];

moduleRoutes.forEach((item) => router.use(item.path, item.route));

export default router;
