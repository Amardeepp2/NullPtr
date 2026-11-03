import { z } from 'zod';
import { VoteValue } from '@prisma/client';

export const listResourcesQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(12),
  search: z.string().optional(),
  tag: z.string().optional(),
  sort: z.enum(['newest', 'top', 'trending']).default('trending'),
});

export const createResourceSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  showAuthor: z.coerce.boolean().default(true),
  tags: z
    .string()
    .transform((val) =>
      val
        .split(',')
        .map((t) => t.trim().replace(/[^a-zA-Z0-9_-]/g, ''))
        .filter(Boolean)
    )
    .optional(),
});

export const voteResourceSchema = z.object({
  value: z.enum(['UP', 'DOWN']),
});

export const reportResourceSchema = z.object({
  reason: z.string().min(5, 'Please provide a clear reason for reporting').max(500),
});

