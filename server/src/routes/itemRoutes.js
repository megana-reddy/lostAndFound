import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import {
  createItem,
  deleteItem,
  getItem,
  getItems,
  getMyItems,
  updateItem,
} from '../controllers/itemController.js';

const router = Router();

// Public browsing endpoints
router.get('/', getItems);

// Authenticated user's own reports (must precede /:type/:id)
router.get('/my', requireAuth, getMyItems);

// Public single item view
router.get('/:type/:id', getItem);

// Authenticated CRUD endpoints
router.post('/', requireAuth, uploadSingleImage('image'), createItem);
router.patch('/:type/:id', requireAuth, uploadSingleImage('image'), updateItem);
router.delete('/:type/:id', requireAuth, deleteItem);

export default router;
