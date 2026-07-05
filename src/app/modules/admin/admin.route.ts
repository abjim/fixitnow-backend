import { UserRole } from '@prisma/client';
import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { BookingControllers } from '../booking/booking.controller';
import { CategoryControllers } from '../category/category.controller';
import { CategoryValidations } from '../category/category.validation';
import { PaymentControllers } from '../payment/payment.controller';
import { UserControllers } from '../user/user.controller';
import { UserValidations } from '../user/user.validation';
import { AdminControllers } from './admin.controller';

const router = Router();

router.use(auth(UserRole.ADMIN));

router.get('/stats', AdminControllers.getDashboardStats);

router.get('/users', UserControllers.getAllUsers);
router.patch(
  '/users/:id',
  validateRequest(UserValidations.updateUserStatusValidationSchema),
  UserControllers.updateUserStatus,
);

router.get('/bookings', BookingControllers.getAllBookings);

router.get('/payments', PaymentControllers.getPayments);

router.get('/categories', CategoryControllers.getAllCategories);
router.post(
  '/categories',
  validateRequest(CategoryValidations.createCategoryValidationSchema),
  CategoryControllers.createCategory,
);
router.patch(
  '/categories/:id',
  validateRequest(CategoryValidations.updateCategoryValidationSchema),
  CategoryControllers.updateCategory,
);
router.delete('/categories/:id', CategoryControllers.deleteCategory);

export const AdminRoutes = router;
