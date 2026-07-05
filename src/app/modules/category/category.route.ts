import { Router } from 'express';
import { CategoryControllers } from './category.controller';

const router = Router();

// create/update/delete category is in admin routes
router.get('/', CategoryControllers.getAllCategories);
router.get('/:id', CategoryControllers.getSingleCategory);

export const CategoryRoutes = router;
