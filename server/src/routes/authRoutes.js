import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getMe, syncProfile, verifyAuthSession } from '../controllers/authController.js';

const router = Router();

router.use(requireAuth);

router.post('/sync', syncProfile);
router.get('/me', getMe);
router.get('/verify', verifyAuthSession);

export default router;
