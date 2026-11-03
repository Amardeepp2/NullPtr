import { prisma } from '../../config/database.js';
import { NotFoundError } from '../../utils/errors.js';

export class LearnService {
  async getTracks() {
    return prisma.track.findMany({
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: { subjects: true },
        },
      },
    });
  }

  async getTrackTree(slug: string, userId?: string) {
    const track = await prisma.track.findUnique({
      where: { slug },
      include: {
        subjects: {
          orderBy: { order: 'asc' },
          include: {
            topics: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                slug: true,
                title: true,
                order: true,
                _count: {
                  select: { problems: true },
                },
              },
            },
          },
        },
      },
    });

    if (!track) {
      throw new NotFoundError(`Track with slug '${slug}' not found`);
    }

    if (!userId) {
      return track;
    }

    // Attach completed state for authenticated user
    const completedTopics = await prisma.userTopicProgress.findMany({
      where: { userId, completed: true },
      select: { topicId: true },
    });
    const completedSet = new Set(completedTopics.map((ct) => ct.topicId));

    return {
      ...track,
      subjects: track.subjects.map((sub) => ({
        ...sub,
        topics: sub.topics.map((t) => ({
          ...t,
          completed: completedSet.has(t.id),
        })),
      })),
    };
  }

  async getTopic(slug: string, userId?: string) {
    const topic = await prisma.topic.findUnique({
      where: { slug },
      include: {
        subject: {
          select: {
            id: true,
            title: true,
            slug: true,
            track: {
              select: { id: true, title: true, slug: true, kind: true },
            },
          },
        },
        problems: {
          select: {
            id: true,
            slug: true,
            title: true,
            difficulty: true,
          },
        },
      },
    });

    if (!topic) {
      throw new NotFoundError(`Topic '${slug}' not found`);
    }

    let completed = false;
    if (userId) {
      const progress = await prisma.userTopicProgress.findUnique({
        where: {
          userId_topicId: {
            userId,
            topicId: topic.id,
          },
        },
      });
      completed = progress?.completed ?? false;
    }

    return {
      ...topic,
      completed,
    };
  }

  async toggleTopicCompletion(topicId: string, userId: string) {
    const topic = await prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) throw new NotFoundError('Topic not found');

    const existing = await prisma.userTopicProgress.findUnique({
      where: {
        userId_topicId: {
          userId,
          topicId,
        },
      },
    });

    const isCompleted = !(existing?.completed ?? false);

    const progress = await prisma.userTopicProgress.upsert({
      where: {
        userId_topicId: {
          userId,
          topicId,
        },
      },
      update: {
        completed: isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
      create: {
        userId,
        topicId,
        completed: isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    // Also record activity log if completed
    if (isCompleted) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      await prisma.activityLog.create({
        data: {
          userId,
          type: 'STUDY',
          minutes: 15,
          date: today,
        },
      });
    }

    return {
      topicId,
      completed: progress.completed,
    };
  }

  async getUserProgress(userId: string) {
    const totalTopics = await prisma.topic.count();
    const completedTopics = await prisma.userTopicProgress.count({
      where: { userId, completed: true },
    });

    const totalProblems = await prisma.problem.count();
    const solvedProblems = await prisma.userProblemProgress.count({
      where: { userId, status: 'SOLVED' },
    });

    return {
      topics: {
        total: totalTopics,
        completed: completedTopics,
        percentage: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      },
      problems: {
        total: totalProblems,
        solved: solvedProblems,
        percentage: totalProblems > 0 ? Math.round((solvedProblems / totalProblems) * 100) : 0,
      },
    };
  }
}

export const learnService = new LearnService();

