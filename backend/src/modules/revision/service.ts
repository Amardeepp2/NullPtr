import { prisma } from '../../config/database.js';
import { RevisionStage } from '@prisma/client';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors.js';

// Standard spaced repetition schedule in days: 3, 7, 21, 45
export const REVISION_INTERVALS: Record<RevisionStage, number> = {
  STAGE_1: 3,
  STAGE_2: 7,
  STAGE_3: 21,
  STAGE_4: 45,
  DONE: 90,
};

export class RevisionService {
  async getDueRevisions(userId: string) {
    const now = new Date();

    return prisma.revision.findMany({
      where: {
        userId,
        nextDue: { lte: now },
      },
      orderBy: { nextDue: 'asc' },
      include: {
        problem: {
          select: {
            id: true,
            slug: true,
            title: true,
            difficulty: true,
            statementMd: true,
          },
        },
        topic: {
          select: {
            id: true,
            slug: true,
            title: true,
            contentMd: true,
          },
        },
      },
    });
  }

  async getAllRevisions(userId: string) {
    return prisma.revision.findMany({
      where: { userId },
      orderBy: { nextDue: 'asc' },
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

  async review(
    revisionId: string,
    userId: string,
    rating: 'again' | 'hard' | 'good' | 'easy'
  ) {
    const rev = await prisma.revision.findUnique({
      where: { id: revisionId },
    });

    if (!rev) throw new NotFoundError('Revision item not found');
    if (rev.userId !== userId) throw new ForbiddenError('Unauthorized');

    let nextStage: RevisionStage = rev.stage;
    let nextIntervalDays = rev.intervalDays;
    let lapses = rev.lapses;

    switch (rating) {
      case 'again':
        // Reset back to stage 1, lapse count + 1, due tomorrow
        nextStage = RevisionStage.STAGE_1;
        nextIntervalDays = 1;
        lapses += 1;
        break;

      case 'hard':
        // Maintain same interval, due in current days count
        nextIntervalDays = Math.max(2, Math.round(rev.intervalDays * 0.8));
        break;

      case 'good':
        // Progress to next stage: STAGE_1(3d) -> STAGE_2(7d) -> STAGE_3(21d) -> STAGE_4(45d) -> DONE
        if (rev.stage === RevisionStage.STAGE_1) {
          nextStage = RevisionStage.STAGE_2;
          nextIntervalDays = 7;
        } else if (rev.stage === RevisionStage.STAGE_2) {
          nextStage = RevisionStage.STAGE_3;
          nextIntervalDays = 21;
        } else if (rev.stage === RevisionStage.STAGE_3) {
          nextStage = RevisionStage.STAGE_4;
          nextIntervalDays = 45;
        } else {
          nextStage = RevisionStage.DONE;
          nextIntervalDays = 90;
        }
        break;

      case 'easy':
        // Skip ahead
        if (rev.stage === RevisionStage.STAGE_1) {
          nextStage = RevisionStage.STAGE_3;
          nextIntervalDays = 21;
        } else if (rev.stage === RevisionStage.STAGE_2) {
          nextStage = RevisionStage.STAGE_4;
          nextIntervalDays = 45;
        } else {
          nextStage = RevisionStage.DONE;
          nextIntervalDays = 90;
        }
        break;
    }

    const nextDue = new Date();
    nextDue.setDate(nextDue.getDate() + nextIntervalDays);

    const updated = await prisma.revision.update({
      where: { id: revisionId },
      data: {
        stage: nextStage,
        intervalDays: nextIntervalDays,
        nextDue,
        lastReviewedAt: new Date(),
        lapses,
      },
      include: {
        problem: { select: { id: true, title: true } },
        topic: { select: { id: true, title: true } },
      },
    });

    // Record activity
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await prisma.activityLog.create({
      data: {
        userId,
        type: 'REVISION',
        minutes: 10,
        date: today,
      },
    });

    return updated;
  }

  async addManual(
    userId: string,
    data: { problemId?: string; topicId?: string }
  ) {
    if (!data.problemId && !data.topicId) {
      throw new BadRequestError('Must provide either problemId or topicId');
    }

    const nextDue = new Date();
    nextDue.setDate(nextDue.getDate() + 3);

    return prisma.revision.upsert({
      where: data.problemId
        ? { userId_problemId: { userId, problemId: data.problemId } }
        : { userId_topicId: { userId, topicId: data.topicId! } },
      update: {
        nextDue,
        stage: RevisionStage.STAGE_1,
        intervalDays: 3,
      },
      create: {
        userId,
        problemId: data.problemId,
        topicId: data.topicId,
        nextDue,
        stage: RevisionStage.STAGE_1,
        intervalDays: 3,
      },
    });
  }
}

export const revisionService = new RevisionService();

