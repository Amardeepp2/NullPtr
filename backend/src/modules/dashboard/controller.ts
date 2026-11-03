import { Request, Response, NextFunction } from 'express';
import { dashboardService } from './service.js';
import { UnauthorizedError } from '../../utils/errors.js';

export class DashboardController {
  async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const summary = await dashboardService.getSummary(req.user.id);
      res.json(summary);
    } catch (err) {
      next(err);
    }
  }
}

export const dashboardController = new DashboardController();

