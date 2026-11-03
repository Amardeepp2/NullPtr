import { Router } from 'express';
import { studyController } from './controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/start', studyController.startSession);
router.post('/stop', studyController.stopSession);
router.get('/active', studyController.getActive);
router.get('/totals', studyController.getDailyTotals);

export default router;

