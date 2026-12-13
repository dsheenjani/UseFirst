import { Router } from 'express';
import healthRoutes from './health.routes.js';
import configRoutes from './config.routes.js';
import authRoutes from './auth.routes.js';
import authenticate from '../middleware/authenticate.js';
import ingredientRoutes from './ingredients.routes.js';
import pantryRoutes from './pantry.routes.js';
import recipeRoutes from './recipes.routes.js';
import shoppingRoutes from './shopping.routes.js';
import wasteRoutes from './waste.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/config', configRoutes);
router.use('/auth', authRoutes);
router.use('/ingredients', authenticate, ingredientRoutes);
router.use('/pantry', authenticate, pantryRoutes);
router.use('/recipes', authenticate, recipeRoutes);
router.use('/shopping', authenticate, shoppingRoutes);
router.use('/waste', authenticate, wasteRoutes);

export default router;
