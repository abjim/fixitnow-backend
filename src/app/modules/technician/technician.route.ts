import { UserRole } from '@prisma/client';
import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { TechnicianControllers } from './technician.controller';
import { TechnicianValidations } from './technician.validation';

// /api/technicians
const publicRouter = Router();

publicRouter.get('/', TechnicianControllers.getAllTechnicians);
publicRouter.get('/:id', TechnicianControllers.getSingleTechnician);

// /api/technician (logged in technician)
const dashboardRouter = Router();

dashboardRouter.get(
  '/profile',
  auth(UserRole.TECHNICIAN),
  TechnicianControllers.getMyProfile,
);

dashboardRouter.put(
  '/profile',
  auth(UserRole.TECHNICIAN),
  validateRequest(TechnicianValidations.updateProfileValidationSchema),
  TechnicianControllers.updateMyProfile,
);

dashboardRouter.get(
  '/availability',
  auth(UserRole.TECHNICIAN),
  TechnicianControllers.getMyAvailability,
);

dashboardRouter.put(
  '/availability',
  auth(UserRole.TECHNICIAN),
  validateRequest(TechnicianValidations.updateAvailabilityValidationSchema),
  TechnicianControllers.updateMyAvailability,
);

export const TechnicianRoutes = publicRouter;
export const TechnicianDashboardRoutes = dashboardRouter;
