import { Request, Response, NextFunction } from 'express';
import { knestService } from './service.js';
import {
  listResourcesQuerySchema,
  createResourceSchema,
  voteResourceSchema,
  reportResourceSchema,
} from './schema.js';
import { UnauthorizedError, BadRequestError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';
import { VoteValue } from '@prisma/client';

export class KnestController {
  async listResources(req: Request, res: Response, next: NextFunction) {
    try {
      const query = listResourcesQuerySchema.parse(req.query);
      const result = await knestService.listResources(query, req.user?.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getResource(req: Request, res: Response, next: NextFunction) {
    try {
      const id = getParam(req.params.id);
      const resource = await knestService.getResource(id, req.user?.id, req.ip);
      res.json(resource);
    } catch (err) {
      next(err);
    }
  }

  async uploadResource(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      if (!req.file) throw new BadRequestError('File attachment is required');

      const body = createResourceSchema.parse(req.body);
      const result = await knestService.uploadResource(req.user.id, req.file, body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  async downloadResource(req: Request, res: Response, next: NextFunction) {
    try {
      const id = getParam(req.params.id);
      const result = await knestService.downloadResource(id, req.user?.id);
      res.redirect(result.downloadUrl);
    } catch (err) {
      next(err);
    }
  }

  async voteResource(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const { value } = voteResourceSchema.parse(req.body);
      const result = await knestService.voteResource(req.user.id, id, value as VoteValue);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async reportResource(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const { reason } = reportResourceSchema.parse(req.body);
      const result = await knestService.reportResource(req.user.id, id, reason);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getTopContributors(_req: Request, res: Response, next: NextFunction) {
    try {
      const contributors = await knestService.getTopContributors();
      res.json(contributors);
    } catch (err) {
      next(err);
    }
  }

  async getRecommended(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const recommended = await knestService.getRecommendedResources(req.user.id);
      res.json(recommended);
    } catch (err) {
      next(err);
    }
  }

  async getMyUploads(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const uploads = await knestService.getMyUploads(req.user.id);
      res.json(uploads);
    } catch (err) {
      next(err);
    }
  }

  async deleteResource(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const result = await knestService.deleteResource(id, req.user.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async listTags(_req: Request, res: Response, next: NextFunction) {
    try {
      const tags = await knestService.listTags();
      res.json(tags);
    } catch (err) {
      next(err);
    }
  }
}

export const knestController = new KnestController();
