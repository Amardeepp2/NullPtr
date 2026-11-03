import { Router } from 'express';
import { revisionController } from './controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/due', revisionController.getDue);
router.get('/all', revisionController.getAll);
router.post('/manual', revisionController.addManual);
router.post('/:id/review', revisionController.review);

export default router;

