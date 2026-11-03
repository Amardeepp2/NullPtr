import { Request, Response, NextFunction } from 'express';
import { remindersService } from './service.js';
import { updateReminderPreferencesSchema, telegramWebhookUpdateSchema } from './schema.js';
import { UnauthorizedError, ForbiddenError } from '../../utils/errors.js';
import { env } from '../../config/env.js';

export class RemindersController {
  async getTelegramToken(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const result = await remindersService.generateTelegramLinkToken(req.user.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async updatePreferences(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const body = updateReminderPreferencesSchema.parse(req.body);
      const updated = await remindersService.updatePreferences(req.user.id, body);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  }

  async handleTelegramWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      // Validate optional secret token header if configured
      if (env.TELEGRAM_WEBHOOK_SECRET) {
        const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
        if (secretHeader !== env.TELEGRAM_WEBHOOK_SECRET) {
          throw new ForbiddenError('Invalid Telegram webhook secret');
        }
      }

      const update = telegramWebhookUpdateSchema.parse(req.body);
      await remindersService.handleTelegramWebhook(update);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
}

export const remindersController = new RemindersController();

