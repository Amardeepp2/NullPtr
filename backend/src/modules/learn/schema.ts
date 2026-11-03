import { z } from 'zod';

export const trackSlugParam = z.object({
  slug: z.string().min(1),
});

export const topicSlugParam = z.object({
  slug: z.string().min(1),
});

export const topicIdParam = z.object({
  id: z.string().cuid(),
});

