import { Router } from 'express';
import { CategoryControllers } from './category.controller';

const router = Router();

// TODO: create, update, delete category (admin)
router.get('/', CategoryControllers.getAllCategories);
router.get('/:id', CategoryControllers.getSingleCategory);

export const CategoryRoutes = router;
