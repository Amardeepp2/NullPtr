import { Request, Response, NextFunction } from 'express';
import { revisionService } from './service.js';
import { reviewRatingSchema, createManualRevisionSchema } from './schema.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';

export class RevisionController {
  async getDue(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const due = await revisionService.getDueRevisions(req.user.id);
      res.json(due);
    } catch (err) {
      next(err);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const all = await revisionService.getAllRevisions(req.user.id);
      res.json(all);
    } catch (err) {
      next(err);
    }
  }

  async review(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const { rating } = reviewRatingSchema.parse(req.body);
      const result = await revisionService.review(id, req.user.id, rating);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async addManual(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const body = createManualRevisionSchema.parse(req.body);
      const result = await revisionService.addManual(req.user.id, body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
}

export const revisionController = new RevisionController();
