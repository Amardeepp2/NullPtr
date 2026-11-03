import { Request, Response, NextFunction } from 'express';
import { problemsService } from './service.js';
import {
  listProblemsQuerySchema,
  runCodeSchema,
  submitCodeSchema,
} from './schema.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';

export class ProblemsController {
  async listProblems(req: Request, res: Response, next: NextFunction) {
    try {
      const query = listProblemsQuerySchema.parse(req.query);
      const result = await problemsService.listProblems(query, req.user?.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getProblem(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = getParam(req.params.slug);
      const problem = await problemsService.getProblemBySlug(slug, req.user?.id);
      res.json(problem);
    } catch (err) {
      next(err);
    }
  }

  async runCode(req: Request, res: Response, next: NextFunction) {
    try {
      const id = getParam(req.params.id);
      const body = runCodeSchema.parse(req.body);
      const result = await problemsService.runCode(id, body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async submitCode(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const body = submitCodeSchema.parse(req.body);
      const result = await problemsService.submitCode(req.user.id, id, body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getSubmission(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const submission = await problemsService.getSubmission(id, req.user.id);
      res.json(submission);
    } catch (err) {
      next(err);
    }
  }

  async getUserSubmissions(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const submissions = await problemsService.getUserSubmissions(req.user.id, id);
      res.json(submissions);
    } catch (err) {
      next(err);
    }
  }
}

export const problemsController = new ProblemsController();
