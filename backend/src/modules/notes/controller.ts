import { Request, Response, NextFunction } from 'express';
import { notesService } from './service.js';
import { createNoteSchema, updateNoteSchema } from './schema.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { getParam } from '../../utils/params.js';

export class NotesController {
  async listNotes(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const search = req.query.search as string | undefined;
      const notes = await notesService.listNotes(req.user.id, search);
      res.json(notes);
    } catch (err) {
      next(err);
    }
  }

  async getNote(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const note = await notesService.getNote(id, req.user.id);
      res.json(note);
    } catch (err) {
      next(err);
    }
  }

  async createNote(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const body = createNoteSchema.parse(req.body);
      const note = await notesService.createNote(req.user.id, body);
      res.status(201).json(note);
    } catch (err) {
      next(err);
    }
  }

  async updateNote(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const body = updateNoteSchema.parse(req.body);
      const updated = await notesService.updateNote(id, req.user.id, body);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  }

  async deleteNote(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError();
      const id = getParam(req.params.id);
      const result = await notesService.deleteNote(id, req.user.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

export const notesController = new NotesController();
