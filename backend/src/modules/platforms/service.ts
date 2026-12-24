import { prisma } from '../../config/database.js';
import { Platform, SyncStatus, Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';
import { logger } from '../../lib/logger.js';
import { dashboardService } from '../dashboard/service.js';
import { leetCodeGqlResponseSchema, codeforcesInfoResponseSchema } from './schema.js';

export interface PlatformSyncResult {
  platform: Platform;
  handle: string;
  totalSolved: number;
  easySolved?: number;
  mediumSolved?: number;
  hardSolved?: number;
  rating?: number;
  rank?: string;
  recentSolves: Array<{
    externalId: string;
    title: string;
    titleSlug?: string;
    difficulty?: string;
    solvedAt: Date;
  }>;
}

export interface PlatformAdapter {
  fetchUserStats(handle: string): Promise<PlatformSyncResult>;
}

// ─── LeetCode Public GraphQL Adapter ─────────────────────────
export class LeetCodeAdapter implements PlatformAdapter {
  async fetchUserStats(handle: string): Promise<PlatformSyncResult> {
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          username
          submitStats {
            acSubmissionNum {
              difficulty
              count
              submissions
            }
          }
        }
        recentAcSubmissionList(username: $username, limit: 15) {
          id
          title
          titleSlug
          timestamp
        }
      }
    `;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
      const response = await fetch('https://leetcode.com/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'NullPointer-SyncAgent/1.0',
        },
        body: JSON.stringify({
          query,
          variables: { username: handle },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`LeetCode API returned ${response.status}`);
      }

      const rawJson = await response.json();
      const parsed = leetCodeGqlResponseSchema.safeParse(rawJson);

      if (!parsed.success || !parsed.data.data.matchedUser) {
        throw new Error(`LeetCode handle '${handle}' not found or schema changed`);
      }

      const submitStats = parsed.data.data.matchedUser.submitStats.acSubmissionNum;
      const allCount = submitStats.find((s) => s.difficulty === 'All')?.count || 0;
      const easyCount = submitStats.find((s) => s.difficulty === 'Easy')?.count || 0;
      const mediumCount = submitStats.find((s) => s.difficulty === 'Medium')?.count || 0;
      const hardCount = submitStats.find((s) => s.difficulty === 'Hard')?.count || 0;

      const recentSolves = (parsed.data.data.recentAcSubmissionList || []).map((sub) => ({
        externalId: sub.id,
        title: sub.title,
        titleSlug: sub.titleSlug,
        solvedAt: new Date(parseInt(sub.timestamp) * 1000),
      }));

      return {
        platform: Platform.LEETCODE,
        handle,
        totalSolved: allCount,
        easySolved: easyCount,
        mediumSolved: mediumCount,
        hardSolved: hardCount,
        recentSolves,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

// ─── Codeforces Public API Adapter ───────────────────────────
export class CodeforcesAdapter implements PlatformAdapter {
  async fetchUserStats(handle: string): Promise<PlatformSyncResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const [infoRes, statusRes] = await Promise.all([
        fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`, {
          signal: controller.signal,
        }),
        fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10000`, {
          signal: controller.signal,
        }),
      ]);

      if (!infoRes.ok) {
        throw new Error(`Codeforces API error: ${infoRes.status}`);
      }

      const rawInfo = await infoRes.json();
      const parsedInfo = codeforcesInfoResponseSchema.safeParse(rawInfo);

      if (!parsedInfo.success || parsedInfo.data.result.length === 0) {
        throw new Error(`Codeforces handle '${handle}' not found`);
      }

      const userInfo = parsedInfo.data.result[0];

      // Extract ALL unique accepted solves for accurate total count, keep latest 25 for recentSolves
      const uniqueSolvedIds = new Set<string>();
      const recentSolves: PlatformSyncResult['recentSolves'] = [];
      if (statusRes.ok) {
        const rawStatus = (await statusRes.json()) as {
          result?: Array<{
            id: number;
            verdict: string;
            creationTimeSeconds: number;
            problem: { contestId?: number; index: string; name: string; rating?: number };
          }>;
        };

        if (Array.isArray(rawStatus.result)) {
          const accepted = rawStatus.result.filter((s) => s.verdict === 'OK');
          for (const sub of accepted) {
            const externalId = `${sub.problem.contestId || 0}-${sub.problem.index}`;
            if (!uniqueSolvedIds.has(externalId)) {
              uniqueSolvedIds.add(externalId);
              if (recentSolves.length < 25) {
                recentSolves.push({
                  externalId,
                  title: sub.problem.name,
                  solvedAt: new Date(sub.creationTimeSeconds * 1000),
                  difficulty: sub.problem.rating ? `${sub.problem.rating}` : undefined,
                });
              }
            }
          }
        }
      }

      return {
        platform: Platform.CODEFORCES,
        handle,
        totalSolved: uniqueSolvedIds.size,
        rating: userInfo.rating,
        rank: userInfo.rank,
        recentSolves,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

// ─── Platform Service ────────────────────────────────────────
export class PlatformsService {
  private leetCodeAdapter = new LeetCodeAdapter();
  private codeforcesAdapter = new CodeforcesAdapter();

  private getAdapter(platform: Platform): PlatformAdapter {
    switch (platform) {
      case Platform.LEETCODE:
        return this.leetCodeAdapter;
      case Platform.CODEFORCES:
        return this.codeforcesAdapter;
      default:
        throw new BadRequestError(`Unsupported platform: ${platform}`);
    }
  }

  async linkHandle(userId: string, platform: Platform, handle: string) {
    // Validate handle by attempting fetch
    const adapter = this.getAdapter(platform);
    let stats: PlatformSyncResult;
    try {
      stats = await adapter.fetchUserStats(handle);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid handle';
      throw new BadRequestError(`Unable to verify handle '${handle}' on ${platform}: ${msg}`);
    }

    // Upsert platform account
    const account = await prisma.platformAccount.upsert({
      where: { userId_platform: { userId, platform } },
      update: {
        handle,
        lastSyncedAt: new Date(),
        lastSyncStatus: SyncStatus.SUCCESS,
        rawStats: stats as unknown as Prisma.InputJsonValue,
      },
      create: {
        userId,
        platform,
        handle,
        lastSyncedAt: new Date(),
        lastSyncStatus: SyncStatus.SUCCESS,
        rawStats: stats as unknown as Prisma.InputJsonValue,
      },
    });

    // Save recent solves
    await this.persistSolves(userId, platform, stats.recentSolves);

    // Ensure dashboard solved counts reflect the newly linked platform immediately
    await dashboardService.invalidateCache(userId);

    return account;
  }

  async unlinkHandle(userId: string, platform: Platform) {
    await prisma.platformAccount.deleteMany({
      where: { userId, platform },
    });
    await dashboardService.invalidateCache(userId);
    return { message: `Unlinked ${platform} account successfully` };
  }

  async syncPlatform(userId: string, platform: Platform) {
    const account = await prisma.platformAccount.findUnique({
      where: { userId_platform: { userId, platform } },
    });

    if (!account) {
      throw new NotFoundError(`No linked ${platform} account found`);
    }

    const adapter = this.getAdapter(platform);
    try {
      const stats = await adapter.fetchUserStats(account.handle);

      await prisma.platformAccount.update({
        where: { id: account.id },
        data: {
          lastSyncedAt: new Date(),
          lastSyncStatus: SyncStatus.SUCCESS,
          rawStats: stats as unknown as Prisma.InputJsonValue,
        },
      });

      await this.persistSolves(userId, platform, stats.recentSolves);
      await dashboardService.invalidateCache(userId);

      return {
        platform,
        handle: account.handle,
        status: SyncStatus.SUCCESS,
        stats,
      };
    } catch (err) {
      logger.error({ err, platform, handle: account.handle }, 'Platform sync failed');
      await prisma.platformAccount.update({
        where: { id: account.id },
        data: {
          lastSyncStatus: SyncStatus.FAILED,
        },
      });
      // Fallback: return last known data with stale indicator
      return {
        platform,
        handle: account.handle,
        status: SyncStatus.FAILED,
        isStale: true,
        stats: account.rawStats,
      };
    }
  }

  private async persistSolves(
    userId: string,
    platform: Platform,
    solves: PlatformSyncResult['recentSolves']
  ) {
    for (const solve of solves) {
      await prisma.platformSolve.upsert({
        where: {
          userId_platform_externalId: {
            userId,
            platform,
            externalId: solve.externalId,
          },
        },
        update: {
          title: solve.title,
          difficulty: solve.difficulty,
          solvedAt: solve.solvedAt,
        },
        create: {
          userId,
          platform,
          externalId: solve.externalId,
          title: solve.title,
          titleSlug: solve.titleSlug,
          difficulty: solve.difficulty,
          solvedAt: solve.solvedAt,
        },
      });
    }
  }

  async getStats(userId: string) {
    const accounts = await prisma.platformAccount.findMany({
      where: { userId },
    });

    const recentSolves = await prisma.platformSolve.findMany({
      where: { userId },
      orderBy: { solvedAt: 'desc' },
      take: 20,
    });

    return {
      accounts,
      recentSolves,
    };
  }
}

export const platformsService = new PlatformsService();

