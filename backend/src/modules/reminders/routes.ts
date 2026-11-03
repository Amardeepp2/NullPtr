import { Router } from 'express';
import { remindersController } from './controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

// Telegram Webhook (Public, secured via secret token header)
router.post('/telegram/webhook', remindersController.handleTelegramWebhook);

// User reminder controls (Authenticated)
router.use(authenticate);
router.post('/telegram/token', remindersController.getTelegramToken);
router.patch('/preferences', remindersController.updatePreferences);

export default router;

