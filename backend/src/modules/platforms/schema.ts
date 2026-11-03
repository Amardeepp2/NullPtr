import { z } from 'zod';
import { Platform } from '@prisma/client';

export const linkPlatformSchema = z.object({
  platform: z.nativeEnum(Platform),
  handle: z.string().min(1, 'Handle cannot be empty').max(50).trim(),
});

export const leetCodeGqlResponseSchema = z.object({
  data: z.object({
    matchedUser: z
      .object({
        username: z.string(),
        submitStats: z.object({
          acSubmissionNum: z.array(
            z.object({
              difficulty: z.string(),
              count: z.number(),
              submissions: z.number(),
            })
          ),
        }),
      })
      .nullable(),
    recentAcSubmissionList: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          titleSlug: z.string(),
          timestamp: z.string(),
        })
      )
      .optional(),
  }),
});

export const codeforcesInfoResponseSchema = z.object({
  status: z.string(),
  result: z.array(
    z.object({
      handle: z.string(),
      rating: z.number().optional(),
      rank: z.string().optional(),
      maxRating: z.number().optional(),
      maxRank: z.string().optional(),
    })
  ),
});

