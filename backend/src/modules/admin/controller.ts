import { Request, Response, NextFunction } from 'express';
import { adminService } from './service.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';
import { z } from 'zod';

const resolveReportSchema = z.object({
  action: z.enum(['DISMISS', 'HIDE_RESOURCE', 'REMOVE_RESOURCE']),
});

const banUserSchema = z.object({
  reason: z.string().min(5),
});

export class AdminController {
  async getReportQueue(_req: Request, res: Response, next: NextFunction) {
    try {
      const queue = await adminService.getReportQueue();
      res.json(queue);
    } catch (err) {
      next(err);
    }
  }

  async resolveReport(req: Request, res: Response, next: NextFunction) {
    try {
      const id = getParam(req.params.id);
      const { action } = resolveReportSchema.parse(req.body);
      const result = await adminService.resolveReport(id, action);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async banUser(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const { reason } = banUserSchema.parse(req.body);
      const result = await adminService.banUser(id, reason, req.user.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async unbanUser(req: Request, res: Response, next: NextFunction) {
    try {
      const id = getParam(req.params.id);
      const result = await adminService.unbanUser(id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string | undefined;
      const result = await adminService.listUsers(page, limit, search);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getPlatformStats(_req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await adminService.getPlatformStats();
      res.json(stats);
    } catch (err) {
      next(err);
    }
  }

  async getImportRuns(_req: Request, res: Response, next: NextFunction) {
    try {
      const runs = await adminService.getImportRuns();
      res.json(runs);
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
