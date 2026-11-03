import { prisma } from '../../config/database.js';
import { NotFoundError, BadRequestError } from '../../utils/errors.js';

export class StudyService {
  async startSession(userId: string, topicId?: string) {
    // Check if there is an active session already
    const active = await prisma.studySession.findFirst({
      where: { userId, endedAt: null },
    });

    if (active) {
      return active;
    }

    return prisma.studySession.create({
      data: {
        userId,
        topicId,
      },
      include: {
        topic: { select: { id: true, title: true, slug: true } },
      },
    });
  }

  async stopSession(userId: string) {
    const active = await prisma.studySession.findFirst({
      where: { userId, endedAt: null },
      orderBy: { startedAt: 'desc' },
    });

    if (!active) {
      throw new BadRequestError('No active study session in progress');
    }

    const now = new Date();
    const durationMinutes = Math.max(1, Math.round((now.getTime() - active.startedAt.getTime()) / (1000 * 60)));

    const updatedSession = await prisma.studySession.update({
      where: { id: active.id },
      data: { endedAt: now },
      include: {
        topic: { select: { id: true, title: true, slug: true } },
      },
    });

    // Log activity
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await prisma.activityLog.create({
      data: {
        userId,
        type: 'STUDY',
        minutes: durationMinutes,
        date: today,
      },
    });

    return {
      session: updatedSession,
      durationMinutes,
    };
  }

  async getActiveSession(userId: string) {
    return prisma.studySession.findFirst({
      where: { userId, endedAt: null },
      include: {
        topic: { select: { id: true, title: true, slug: true } },
      },
    });
  }

  async getDailyTotals(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const logs = await prisma.activityLog.findMany({
      where: {
        userId,
        date: today,
      },
    });

    const totalMinutes = logs.reduce((sum, l) => sum + l.minutes, 0);

    return {
      date: today.toISOString().split('T')[0],
      totalMinutes,
      logs,
    };
  }
}

export const studyService = new StudyService();

