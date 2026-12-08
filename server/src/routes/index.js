import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import itemRoutes from './itemRoutes.js';
import matchRoutes from './matchRoutes.js';
import verificationRoutes from './verificationRoutes.js';
import notificationRoutes from './notificationRoutes.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    name: 'The Lost & Found Detective API',
    version: 'v1',
    endpoints: {
      health: '/api/v1/health',
      auth: '/api/v1/auth',
      items: '/api/v1/items',
      matches: '/api/v1/matches',
      verification: '/api/v1/verification',
      notifications: '/api/v1/notifications',
    },
  });
});

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/items', itemRoutes);
router.use('/matches', matchRoutes);
router.use('/verification', verificationRoutes);
router.use('/notifications', notificationRoutes);

// Phase 5 feature routers will be mounted here:
// router.use('/recovery', recoveryRoutes);
// router.use('/admin', adminRoutes);

export default router;
