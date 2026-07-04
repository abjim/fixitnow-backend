import { UserRole } from '@prisma/client';
import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { BookingControllers } from './booking.controller';
import { BookingValidations } from './booking.validation';

// /api/bookings
const customerRouter = Router();

customerRouter.post(
  '/',
  auth(UserRole.CUSTOMER),
  validateRequest(BookingValidations.createBookingValidationSchema),
  BookingControllers.createBooking,
);

customerRouter.get(
  '/',
  auth(UserRole.CUSTOMER),
  BookingControllers.getMyBookings,
);

customerRouter.get(
  '/:id',
  auth(UserRole.CUSTOMER, UserRole.TECHNICIAN, UserRole.ADMIN),
  BookingControllers.getSingleBooking,
);

customerRouter.patch(
  '/:id/cancel',
  auth(UserRole.CUSTOMER),
  validateRequest(BookingValidations.cancelBookingValidationSchema),
  BookingControllers.cancelBooking,
);

// /api/technician/bookings
const technicianRouter = Router();

technicianRouter.use(auth(UserRole.TECHNICIAN));

technicianRouter.get('/', BookingControllers.getTechnicianBookings);

technicianRouter.patch(
  '/:id',
  validateRequest(BookingValidations.updateBookingStatusValidationSchema),
  BookingControllers.updateBookingStatus,
);

export const BookingRoutes = customerRouter;
export const TechnicianBookingRoutes = technicianRouter;
