import { startJudgeWorker } from './jobs/judgeWorker.js';
import { startSchedulerWorker, setupRepeatableJobs } from './jobs/schedulerWorker.js';
import { logger } from './lib/logger.js';
import { prisma } from './config/database.js';
import { redis } from './config/redis.js';

async function bootstrapWorker() {
  logger.info('🚀 Starting Null Pointer Background Worker Process...');

  try {
    // 1. Initialize BullMQ Repeatable Jobs
    await setupRepeatableJobs();

    // 2. Start Worker Processors
    const judgeWorker = startJudgeWorker();
    const schedulerWorker = startSchedulerWorker();

    logger.info('✅ Background workers actively listening for jobs');

    // 3. Graceful Shutdown
    const shutdown = async (signal: string) => {
      logger.info({ signal }, 'Shutting down worker process gracefully...');
      await Promise.all([judgeWorker.close(), schedulerWorker.close()]);
      await prisma.$disconnect();
      redis.disconnect();
      logger.info('Worker process cleanly terminated');
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.error({ error }, 'Fatal error during worker bootstrap');
    process.exit(1);
  }
}

bootstrapWorker();

