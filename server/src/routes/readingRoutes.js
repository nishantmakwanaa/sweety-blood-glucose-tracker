import { Router } from 'express';
import {
  createReading,
  deleteReading,
  getReading,
  listReadings,
  updateReading,
} from '../controllers/readingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listReadings);
router.post('/', createReading);
router.get('/:id', getReading);
router.patch('/:id', updateReading);
router.delete('/:id', deleteReading);

export default router;
