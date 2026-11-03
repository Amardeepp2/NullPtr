import { Router } from 'express';
import { platformsController } from './controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/link', platformsController.linkHandle);
router.delete('/:platform', platformsController.unlinkHandle);
router.post('/:platform/sync', platformsController.syncPlatform);
router.get('/stats', platformsController.getStats);

export default router;

