import { UserRole } from '@prisma/client';
import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ReviewControllers } from './review.controller';
import { ReviewValidations } from './review.validation';

const router = Router();

router.post(
  '/',
  auth(UserRole.CUSTOMER),
  validateRequest(ReviewValidations.createReviewValidationSchema),
  ReviewControllers.createReview,
);

router.get('/my-reviews', auth(UserRole.CUSTOMER), ReviewControllers.getMyReviews);

router.get('/technician/:technicianId', ReviewControllers.getTechnicianReviews);

export const ReviewRoutes = router;
