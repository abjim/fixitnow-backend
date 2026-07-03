import { UserRole } from '@prisma/client';
import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ServiceControllers } from './service.controller';
import { ServiceValidations } from './service.validation';

// /api/services
const publicRouter = Router();

publicRouter.get('/', ServiceControllers.getAllServices);
publicRouter.get('/:id', ServiceControllers.getSingleService);

// /api/technician/services
const technicianRouter = Router();

technicianRouter.use(auth(UserRole.TECHNICIAN));

technicianRouter.get('/', ServiceControllers.getMyServices);

technicianRouter.post(
  '/',
  validateRequest(ServiceValidations.createServiceValidationSchema),
  ServiceControllers.createService,
);

technicianRouter.patch(
  '/:id',
  validateRequest(ServiceValidations.updateServiceValidationSchema),
  ServiceControllers.updateService,
);

technicianRouter.delete('/:id', ServiceControllers.deleteService);

export const ServiceRoutes = publicRouter;
export const TechnicianServiceRoutes = technicianRouter;
