import { Request, Response, NextFunction } from 'express';
import { learnService } from './service.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';

export class LearnController {
  async getTracks(_req: Request, res: Response, next: NextFunction) {
    try {
      const tracks = await learnService.getTracks();
      res.json(tracks);
    } catch (err) {
      next(err);
    }
  }

  async getTrackTree(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = getParam(req.params.slug);
      const track = await learnService.getTrackTree(slug, req.user?.id);
      res.json(track);
    } catch (err) {
      next(err);
    }
  }

  async getTopic(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = getParam(req.params.slug);
      const topic = await learnService.getTopic(slug, req.user?.id);
      res.json(topic);
    } catch (err) {
      next(err);
    }
  }

  async toggleTopicCompletion(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const result = await learnService.toggleTopicCompletion(id, req.user.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getUserProgress(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const progress = await learnService.getUserProgress(req.user.id);
      res.json(progress);
    } catch (err) {
      next(err);
    }
  }
}

export const learnController = new LearnController();
