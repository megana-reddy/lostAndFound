import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getMyNotifications,
  markAllAsRead,
  markAsRead,
} from '../controllers/notificationController.js';

const router = Router();

router.use(requireAuth);

router.get('/', getMyNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);

export default router;
