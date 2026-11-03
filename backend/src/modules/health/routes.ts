import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { redis } from '../../config/redis.js';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'UP',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/ready', async (_req: Request, res: Response) => {
  const checks = {
    database: 'DOWN',
    redis: 'DOWN',
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = 'UP';
  } catch {
    // DB check failed
  }

  try {
    const pong = await redis.ping();
    if (pong === 'PONG') {
      checks.redis = 'UP';
    }
  } catch {
    // Redis check failed
  }

  const isReady = checks.database === 'UP' && checks.redis === 'UP';

  res.status(isReady ? 200 : 503).json({
    status: isReady ? 'READY' : 'DEGRADED',
    checks,
  });
});

export default router;

