import { z } from 'zod';

export const reviewRatingSchema = z.object({
  rating: z.enum(['again', 'hard', 'good', 'easy']),
});

export const createManualRevisionSchema = z.object({
  problemId: z.string().cuid().optional(),
  topicId: z.string().cuid().optional(),
});

