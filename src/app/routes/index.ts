import { Router } from 'express';
import { AuthRoutes } from '../modules/auth/auth.route';
import { CategoryRoutes } from '../modules/category/category.route';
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
    path: '/technician',
    route: TechnicianDashboardRoutes,
  },
];

moduleRoutes.forEach((item) => router.use(item.path, item.route));

export default router;
