import { prisma } from '../../config/database.js';
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';
import { Prisma } from '@prisma/client';

export class NotesService {
  async listNotes(userId: string, search?: string) {
    const where: Prisma.NoteWhereInput = { userId };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { bodyMd: { contains: search, mode: 'insensitive' } },
      ];
    }

    return prisma.note.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        problem: {
          select: { id: true, slug: true, title: true, difficulty: true },
        },
        topic: {
          select: { id: true, slug: true, title: true },
        },
      },
    });
  }

  async getNote(id: string, userId: string) {
    const note = await prisma.note.findUnique({
      where: { id },
      include: {
        problem: {
          select: { id: true, slug: true, title: true, difficulty: true },
        },
        topic: {
          select: { id: true, slug: true, title: true },
        },
      },
    });

    if (!note) throw new NotFoundError('Note not found');
    if (note.userId !== userId) throw new ForbiddenError('Unauthorized view');

    return note;
  }

  async createNote(
    userId: string,
    data: {
      title: string;
      bodyMd: string;
      problemId?: string;
      topicId?: string;
      snippets?: Record<string, unknown>;
    }
  ) {
    const note = await prisma.note.create({
      data: {
        userId,
        title: data.title,
        bodyMd: data.bodyMd,
        problemId: data.problemId,
        topicId: data.topicId,
        snippets: data.snippets as unknown as Prisma.InputJsonValue,
      },
      include: {
        problem: {
          select: { id: true, slug: true, title: true },
        },
        topic: {
          select: { id: true, slug: true, title: true },
        },
      },
    });

    // Record activity
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await prisma.activityLog.create({
      data: {
        userId,
        type: 'NOTE',
        minutes: 10,
        date: today,
      },
    });

    return note;
  }

  async updateNote(
    id: string,
    userId: string,
    data: {
      title?: string;
      bodyMd?: string;
      snippets?: Record<string, unknown>;
    }
  ) {
    const existing = await prisma.note.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Note not found');
    if (existing.userId !== userId) throw new ForbiddenError('Unauthorized');

    return prisma.note.update({
      where: { id },
      data: {
        title: data.title,
        bodyMd: data.bodyMd,
        snippets: data.snippets as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async deleteNote(id: string, userId: string) {
    const existing = await prisma.note.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Note not found');
    if (existing.userId !== userId) throw new ForbiddenError('Unauthorized');

    await prisma.note.delete({ where: { id } });
    return { message: 'Note deleted successfully' };
  }
}

export const notesService = new NotesService();

