import { Queue, Worker, Job } from 'bullmq';
import { redis } from '../config/redis.js';
import { problemsService } from '../modules/problems/service.js';
import { logger } from '../lib/logger.js';

export const JUDGE_QUEUE_NAME = 'nullpointer-judge-queue';

export const judgeQueue = new Queue(JUDGE_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
    removeOnComplete: 200,
    removeOnFail: 500,
  },
});

export interface JudgeJobData {
  userId: string;
  problemId: string;
  language: string;
  sourceCode: string;
}

export function startJudgeWorker() {
  const worker = new Worker(
    JUDGE_QUEUE_NAME,
    async (job: Job<JudgeJobData>) => {
      logger.info({ jobId: job.id, data: job.data }, 'Processing code execution job');
      const { userId, problemId, language, sourceCode } = job.data;
      return problemsService.submitCode(userId, problemId, { language, sourceCode });
    },
    {
      connection: redis,
      concurrency: 5,
    }
  );

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id }, 'Judge job completed successfully');
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Judge job execution failed');
  });

  return worker;
}

