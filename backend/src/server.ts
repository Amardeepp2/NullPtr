import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import crypto from 'crypto';
import path from 'path';

import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './config/database.js';
import { redis } from './config/redis.js';
import { swaggerSpec } from './lib/swagger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { globalLimiter } from './middleware/rateLimiter.js';
import { ForbiddenError } from './utils/errors.js';

// Route imports
import authRoutes from './modules/auth/routes.js';
import learnRoutes from './modules/learn/routes.js';
import problemsRoutes from './modules/problems/routes.js';
import dashboardRoutes from './modules/dashboard/routes.js';
import notesRoutes from './modules/notes/routes.js';
import revisionRoutes from './modules/revision/routes.js';
import platformsRoutes from './modules/platforms/routes.js';
import studyRoutes from './modules/study/routes.js';
import remindersRoutes from './modules/reminders/routes.js';
import knestRoutes from './modules/knest/routes.js';
import adminRoutes from './modules/admin/routes.js';
import healthRoutes from './modules/health/routes.js';
import notificationRoutes from './modules/notifications/routes.js';

const app = express();

// Trust reverse proxy (Vercel, Render, Railway, Cloudflare)
app.set('trust proxy', 1);

// Request ID attachment
app.use((req: Request, res: Response, next: NextFunction) => {
  const reqId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
  req.headers['x-request-id'] = reqId;
  res.setHeader('x-request-id', reqId);
  next();
});

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows SPA inline scripts/styles for Monaco editor & fonts
    crossOriginEmbedderPolicy: false,
  })
);

// Compression
app.use(compression());

// Structured logging
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => (req.headers['x-request-id'] as string) || crypto.randomUUID(),
  })
);

// CORS Allowlist (strip trailing slashes so exact origin checks always match)
const allowedOrigins = env.CORS_ORIGINS.split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes(normalizedOrigin) ||
        allowedOrigins.includes('*') ||
        (env.NODE_ENV === 'development' && (/^http:\/\/localhost:\d+$/.test(normalizedOrigin) || /^http:\/\/127\.0\.0\.1:\d+$/.test(normalizedOrigin)))
      ) {
        return callback(null, true);
      }
      return callback(new ForbiddenError(`Origin '${origin}' is not allowed by CORS policy`, 'CORS_FORBIDDEN'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id', 'x-telegram-bot-api-secret-token'],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Static uploads serving for local dev
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Swagger Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Global Rate Limiter
app.use(globalLimiter);

// ─── Root Info & Health Checks ─────────────────────────────
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'Null Pointer (∅*) API',
    status: 'UP',
    health: '/health',
    ready: '/ready',
    docs: '/api/docs',
  });
});
app.use('/', healthRoutes);
app.use('/api/v1', healthRoutes);

// ─── API Routes (under /api/v1) ───────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/learn', learnRoutes);
app.use('/api/v1', learnRoutes); // Exposes /tracks, /topics directly under /api/v1
app.use('/api/v1/problems', problemsRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/notes', notesRoutes);
app.use('/api/v1/revisions', revisionRoutes);
app.use('/api/v1/platforms', platformsRoutes);
app.use('/api/v1/study', studyRoutes);
app.use('/api/v1/reminders', remindersRoutes);
app.use('/api/v1/knest', knestRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/notifications', notificationRoutes);

// JSON 404 handler (prevents raw Express HTML error pages)
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `API endpoint not found (${req.method} ${req.path}).`,
    },
  });
});

// Central error handler
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  logger.info(`✨ Null Pointer (∅*) API running on port ${env.PORT} in ${env.NODE_ENV} mode`);
  logger.info(`📚 Swagger Docs available at http://localhost:${env.PORT}/api/docs`);
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info({ signal }, 'Graceful shutdown initiated...');
  server.close(async () => {
    logger.info('HTTP server closed.');
    await prisma.$disconnect();
    redis.disconnect();
    logger.info('Database & Redis connections terminated. Process exiting.');
    process.exit(0);
  });

  // Force exit after 10s if hanging
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

export default app;

