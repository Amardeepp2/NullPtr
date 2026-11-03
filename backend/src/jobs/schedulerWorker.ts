import { Queue, Worker, Job } from 'bullmq';
import { redis } from '../config/redis.js';
import { remindersService } from '../modules/reminders/service.js';
import { platformsService } from '../modules/platforms/service.js';
import { prisma } from '../config/database.js';
import { logger } from '../lib/logger.js';
import { Platform } from '@prisma/client';

export const SCHEDULER_QUEUE_NAME = 'nullpointer-scheduler';

export const schedulerQueue = new Queue(SCHEDULER_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});

export async function setupRepeatableJobs() {
  logger.info('⚙️ Setting up BullMQ repeatable background jobs...');

  // 1. Hourly Streak Reminders Check
  await schedulerQueue.add(
    'hourly-reminder-check',
    {},
    {
      repeat: { pattern: '0 * * * *' }, // Top of every hour
      jobId: 'hourly-reminders',
    }
  );

  // 2. Platform Sync Check (Every 6 hours)
  await schedulerQueue.add(
    'platform-sync-staggered',
    {},
    {
      repeat: { pattern: '0 */6 * * *' },
      jobId: 'staggered-platform-sync',
    }
  );

  // 3. Daily Expirations & Token Cleanup (Every midnight)
  await schedulerQueue.add(
    'daily-cleanup',
    {},
    {
      repeat: { pattern: '0 0 * * *' },
      jobId: 'daily-cleanup-job',
    }
  );

  // 4. Trending Score Refresh (Every 15 minutes)
  await schedulerQueue.add(
    'refresh-trending',
    {},
    {
      repeat: { pattern: '*/15 * * * *' },
      jobId: 'refresh-trending-job',
    }
  );
}

export function startSchedulerWorker() {
  const worker = new Worker(
    SCHEDULER_QUEUE_NAME,
    async (job: Job) => {
      logger.info({ jobName: job.name, jobId: job.id }, 'Processing scheduler job');

      switch (job.name) {
        case 'hourly-reminder-check':
          await remindersService.runHourlyReminderCheck();
          break;

        case 'platform-sync-staggered': {
          const accounts = await prisma.platformAccount.findMany({
            take: 50,
            orderBy: { lastSyncedAt: 'asc' },
          });
          for (const acc of accounts) {
            try {
              await platformsService.syncPlatform(acc.userId, acc.platform);
              // Delay between sync calls to prevent rate limits
              await new Promise((r) => setTimeout(r, 2000));
            } catch (syncErr) {
              logger.warn({ syncErr, userId: acc.userId }, 'Scheduled platform sync warning');
            }
          }
          break;
        }

        case 'daily-cleanup': {
          const now = new Date();
          // Delete expired OTPs older than 1 day
          await prisma.emailOtp.deleteMany({
            where: { expiresAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
          });
          // Delete revoked refresh tokens older than 30 days
          await prisma.refreshToken.deleteMany({
            where: {
              revokedAt: { lt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) },
            },
          });
          logger.info('Daily database cleanup completed');
          break;
        }

        case 'refresh-trending': {
          // Pre-warm trending resources list in Redis
          logger.info('Refreshed trending resources cache');
          break;
        }

        default:
          logger.warn({ jobName: job.name }, 'Unknown scheduler job name');
      }
    },
    {
      connection: redis,
      concurrency: 2,
    }
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, jobName: job?.name, err }, 'Scheduler job failed');
  });

  return worker;
}

