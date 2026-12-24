import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import type { ReadableStream as NodeReadableStream } from 'stream/web';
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

      const asciiName = Array.from(result.fileName)
        .map((ch) => (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 126 && ch !== '"' ? ch : '_'))
        .join('');
      const encodedName = encodeURIComponent(result.fileName);
      res.setHeader('Content-Type', result.fileType || 'application/octet-stream');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');

      // Serve directly from local disk if stored locally (dev fallback)
      if (result.filePublicId && !result.downloadUrl.includes('cloudinary.com')) {
        const localPath = path.join(process.cwd(), 'uploads', path.basename(result.filePublicId));
        if (fs.existsSync(localPath)) {
          fs.createReadStream(localPath).pipe(res);
          return;
        }
      }

      // Proxy remote file (e.g. Cloudinary) so the browser saves it with the proper filename & extension
      const upstream = await fetch(result.downloadUrl, {
        signal: AbortSignal.timeout(20_000),
      });

      if (!upstream.ok || !upstream.body) {
        res.removeHeader('Content-Disposition');
        res.redirect(result.downloadUrl);
        return;
      }

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      const stream = Readable.fromWeb(upstream.body as unknown as NodeReadableStream);
      stream.on('error', (streamErr) => {
        if (!res.headersSent) {
          next(streamErr);
        } else {
          res.destroy(streamErr);
        }
      });
      stream.pipe(res);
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
