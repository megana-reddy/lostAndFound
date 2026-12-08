import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  dismissMatch,
  getMatch,
  getMyMatches,
  rescanItem,
} from '../controllers/matchController.js';

const router = Router();

router.use(requireAuth);

router.get('/', getMyMatches);
router.post('/rescan/:type/:id', rescanItem);
router.get('/:matchId', getMatch);
router.post('/:matchId/dismiss', dismissMatch);

export default router;
