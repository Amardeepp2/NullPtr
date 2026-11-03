import { Request, Response, NextFunction } from 'express';
import { platformsService } from './service.js';
import { linkPlatformSchema } from './schema.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';
import { Platform } from '@prisma/client';

export class PlatformsController {
  async linkHandle(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const { platform, handle } = linkPlatformSchema.parse(req.body);
      const result = await platformsService.linkHandle(req.user.id, platform, handle);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  async unlinkHandle(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const platformStr = getParam(req.params.platform);
      const platform = platformStr.toUpperCase() as Platform;
      const result = await platformsService.unlinkHandle(req.user.id, platform);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async syncPlatform(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const platformStr = getParam(req.params.platform);
      const platform = platformStr.toUpperCase() as Platform;
      const result = await platformsService.syncPlatform(req.user.id, platform);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const stats = await platformsService.getStats(req.user.id);
      res.json(stats);
    } catch (err) {
      next(err);
    }
  }
}

export const platformsController = new PlatformsController();
