import { Request, Response, NextFunction } from 'express';
import { studyService } from './service.js';
import { startStudySessionSchema } from './schema.js';
import { UnauthorizedError } from '../../utils/errors.js';

export class StudyController {
  async startSession(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const { topicId } = startStudySessionSchema.parse(req.body);
      const session = await studyService.startSession(req.user.id, topicId);
      res.status(201).json(session);
    } catch (err) {
      next(err);
    }
  }

  async stopSession(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const result = await studyService.stopSession(req.user.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getActive(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const active = await studyService.getActiveSession(req.user.id);
      res.json(active);
    } catch (err) {
      next(err);
    }
  }

  async getDailyTotals(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const totals = await studyService.getDailyTotals(req.user.id);
      res.json(totals);
    } catch (err) {
      next(err);
    }
  }
}

export const studyController = new StudyController();

