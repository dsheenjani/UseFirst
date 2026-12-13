import { Router } from 'express';
import { currentUser, loginUser, logoutUser, registerUser } from '../controllers/auth.controller.js';
import authenticate from '../middleware/authenticate.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import validate from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validators/auth.js';

const router = Router();

router.use(authLimiter);
router.post('/register', validate(registerSchema, 'body'), registerUser);
router.post('/login', validate(loginSchema, 'body'), loginUser);
router.post('/logout', authenticate, logoutUser);
router.get('/me', authenticate, currentUser);

export default router;
