import { z } from 'zod';
import { Difficulty } from '@prisma/client';

export const listProblemsQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  difficulty: z.nativeEnum(Difficulty).optional(),
  topic: z.string().optional(),
  search: z.string().optional(),
  status: z.enum(['ALL', 'SOLVED', 'ATTEMPTED', 'UNATTEMPTED']).default('ALL'),
});

export const runCodeSchema = z.object({
  language: z.enum(['cpp', 'c', 'java', 'python', 'javascript']),
  sourceCode: z.string().min(1, 'Source code cannot be empty').max(65536, 'Code size exceeds 64KB limit'),
  customInput: z.string().max(32768).optional(),
});

export const submitCodeSchema = z.object({
  language: z.enum(['cpp', 'c', 'java', 'python', 'javascript']),
  sourceCode: z.string().min(1, 'Source code cannot be empty').max(65536, 'Code size exceeds 64KB limit'),
});

