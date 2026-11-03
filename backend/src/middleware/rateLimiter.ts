import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis } from '../config/redis.js';
import { Request } from 'express';

// Safe Redis Store creation (handles fallback)
const getStore = (prefix: string) => {
  try {
    return new RedisStore({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      sendCommand: (...args: string[]) => (redis as any).call(...args),
      prefix: `rl:${prefix}:`,
    });
  } catch {
    return undefined; // In-memory fallback
  }
};

// Global rate limiter: 300 requests per 15 minutes per IP
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  store: getStore('global'),
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again later.',
    },
  },
});

// Auth endpoint limiter: 15 attempts per 15 minutes
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  store: getStore('auth'),
  message: {
    error: {
      code: 'AUTH_RATE_LIMIT',
      message: 'Too many authentication attempts. Please try again after 15 minutes.',
    },
  },
});

// Practice code run limiter: 20 runs / min / user (or IP)
export const codeRunLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.id || req.ip || 'anonymous',
  store: getStore('coderun'),
  message: {
    error: {
      code: 'RUN_RATE_LIMIT',
      message: 'Rate limit exceeded: maximum 20 code runs per minute.',
    },
  },
});

// Problem submission limiter: 10 submissions / min / user
export const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.id || req.ip || 'anonymous',
  store: getStore('submit'),
  message: {
    error: {
      code: 'SUBMIT_RATE_LIMIT',
      message: 'Rate limit exceeded: maximum 10 submissions per minute.',
    },
  },
});
