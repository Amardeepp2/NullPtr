import { Router } from 'express';
import { learnController } from './controller.js';
import { authenticate, optionalAuth } from '../../middleware/auth.js';

const router = Router();

router.get('/tracks', learnController.getTracks);
router.get('/tracks/:slug', optionalAuth, learnController.getTrackTree);
router.get('/topics/:slug', optionalAuth, learnController.getTopic);
router.post('/topics/:id/complete', authenticate, learnController.toggleTopicCompletion);
router.get('/progress', authenticate, learnController.getUserProgress);

export default router;

