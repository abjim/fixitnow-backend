import { Router } from 'express';

const router = Router();

const moduleRoutes: { path: string; route: Router }[] = [];

moduleRoutes.forEach((item) => router.use(item.path, item.route));

export default router;
