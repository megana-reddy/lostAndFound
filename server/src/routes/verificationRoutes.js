import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  confirmDecision,
  createChallenge,
  getChallenge,
  submitAnswers,
} from '../controllers/verificationController.js';

const router = Router();

router.use(requireAuth);

router.post('/:matchId/challenge', createChallenge);
router.get('/:matchId', getChallenge);
router.post('/:matchId/submit', submitAnswers);
router.post('/:matchId/confirm', confirmDecision);

export default router;
