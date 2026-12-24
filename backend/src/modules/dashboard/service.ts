import { prisma } from '../../config/database.js';
import { redis } from '../../config/redis.js';
import { Difficulty, Platform } from '@prisma/client';
import { logger } from '../../lib/logger.js';

export interface DashboardSummary {
  solvedStats: {
    total: number;
    inApp: number;
    leetCode: number;
    codeforces: number;
    byDifficulty: {
      easy: number;
      medium: number;
      hard: number;
    };
  };
  streak: {
    current: number;
    longest: number;
    isActiveToday: boolean;
  };
  revision: {
    dueCount: number;
  };
  study: {
    totalMinutesToday: number;
    totalMinutesWeek: number;
  };
  weeklyActivity: Array<{
    day: string;
    date: string;
    minutes: number;
  }>;
  heatmap: Array<{
    date: string;
    count: number;
  }>;
}

export class DashboardService {
  async getSummary(userId: string): Promise<DashboardSummary> {
    const cacheKey = `dash:summary:${userId}`;

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {
      // Continue on cache miss/error
    }

    // 1. In-App Solves
    const inAppSolves = await prisma.userProblemProgress.findMany({
      where: { userId, status: 'SOLVED' },
      include: {
        problem: {
          select: { difficulty: true },
        },
      },
    });

    // 2. Synced Platform Accounts
    const platformAccounts = await prisma.platformAccount.findMany({
      where: { userId },
    });

    let lcTotal = 0;
    let lcEasy = 0;
    let lcMed = 0;
    let lcHard = 0;
    let cfTotal = 0;

    for (const acc of platformAccounts) {
      if (acc.platform === Platform.LEETCODE && acc.rawStats) {
        const stats = acc.rawStats as {
          totalSolved?: number;
          easySolved?: number;
          mediumSolved?: number;
          hardSolved?: number;
        };
        lcTotal = stats.totalSolved || 0;
        lcEasy = stats.easySolved || 0;
        lcMed = stats.mediumSolved || 0;
        lcHard = stats.hardSolved || 0;
      } else if (acc.platform === Platform.CODEFORCES && acc.rawStats) {
        const stats = acc.rawStats as { totalSolved?: number };
        cfTotal = stats.totalSolved || 0;
      }
    }

    const inAppEasy = inAppSolves.filter((p) => p.problem.difficulty === Difficulty.EASY).length;
    const inAppMed = inAppSolves.filter((p) => p.problem.difficulty === Difficulty.MEDIUM).length;
    const inAppHard = inAppSolves.filter((p) => p.problem.difficulty === Difficulty.HARD).length;

    // 3. Spaced Repetition Due Count
    const dueCount = await prisma.revision.count({
      where: {
        userId,
        nextDue: { lte: new Date() },
      },
    });

    // 4. Activity Heatmap & Streaks (Last 365 days)
    const oneYearAgo = new Date();
    oneYearAgo.setDate(oneYearAgo.getDate() - 365);
    oneYearAgo.setHours(0, 0, 0, 0);

    const activities = await prisma.activityLog.findMany({
      where: {
        userId,
        date: { gte: oneYearAgo },
      },
      orderBy: { date: 'asc' },
    });

    // Group activities by date string YYYY-MM-DD
    const dateCounts: Record<string, number> = {};
    const dateMinutes: Record<string, number> = {};
    let minutesToday = 0;
    let minutesWeek = 0;

    const todayStr = new Date().toISOString().split('T')[0];
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    for (const act of activities) {
      const dStr = act.date.toISOString().split('T')[0];
      dateCounts[dStr] = (dateCounts[dStr] || 0) + 1;
      dateMinutes[dStr] = (dateMinutes[dStr] || 0) + act.minutes;

      if (dStr === todayStr) {
        minutesToday += act.minutes;
      }
      if (act.date >= sevenDaysAgo) {
        minutesWeek += act.minutes;
      }
    }

    // Build real last-7-days activity array (oldest -> today)
    const weeklyActivity: Array<{ day: string; date: string; minutes: number }> = [];
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - offset);
      const dStr = d.toISOString().split('T')[0];
      weeklyActivity.push({
        day: dayLabels[d.getUTCDay()],
        date: dStr,
        minutes: dateMinutes[dStr] || 0,
      });
    }

    // Calculate Streaks
    const sortedDates = Object.keys(dateCounts).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let prevDate: Date | null = null;

    const isTodayActive = !!dateCounts[todayStr];

    for (const dStr of sortedDates) {
      const curDate = new Date(dStr);
      if (prevDate) {
        const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      if (tempStreak > longestStreak) longestStreak = tempStreak;
      prevDate = curDate;
    }

    // Determine if current streak is ongoing
    if (isTodayActive) {
      currentStreak = tempStreak;
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = yesterday.toISOString().split('T')[0];
      if (dateCounts[yStr]) {
        currentStreak = tempStreak;
      } else {
        currentStreak = 0;
      }
    }

    const heatmap = Object.entries(dateCounts).map(([date, count]) => ({ date, count }));

    const summary: DashboardSummary = {
      solvedStats: {
        total: inAppSolves.length + lcTotal + cfTotal,
        inApp: inAppSolves.length,
        leetCode: lcTotal,
        codeforces: cfTotal,
        byDifficulty: {
          easy: inAppEasy + lcEasy,
          medium: inAppMed + lcMed,
          hard: inAppHard + lcHard,
        },
      },
      streak: {
        current: currentStreak,
        longest: longestStreak,
        isActiveToday: isTodayActive,
      },
      revision: {
        dueCount,
      },
      study: {
        totalMinutesToday: minutesToday,
        totalMinutesWeek: minutesWeek,
      },
      weeklyActivity,
      heatmap,
    };

    // Cache in Redis for 10 minutes
    try {
      await redis.set(cacheKey, JSON.stringify(summary), 'EX', 600);
    } catch (err) {
      logger.warn({ err }, 'Failed to set redis dashboard cache');
    }

    return summary;
  }

  async invalidateCache(userId: string) {
    try {
      await redis.del(`dash:summary:${userId}`);
    } catch {
      // Ignore
    }
  }
}

export const dashboardService = new DashboardService();

