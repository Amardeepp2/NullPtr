import { z } from 'zod';

export const startStudySessionSchema = z.object({
  topicId: z.string().cuid().optional(),
});

