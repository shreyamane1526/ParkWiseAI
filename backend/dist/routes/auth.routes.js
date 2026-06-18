import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
const router = Router();
const controller = new AuthController();
router.post('/login', optionalAuth, (req, res) => controller.login(req, res));
router.post('/signup', optionalAuth, (req, res) => controller.signup(req, res));
router.get('/profile', authenticate, (req, res) => controller.profile(req, res));
router.post('/refresh', authenticate, (req, res) => controller.refreshToken(req, res));
export default router;
//# sourceMappingURL=auth.routes.js.map