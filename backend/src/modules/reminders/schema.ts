import { z } from 'zod';

export const updateReminderPreferencesSchema = z.object({
  reminderEmailEnabled: z.boolean().optional(),
  reminderTelegramEnabled: z.boolean().optional(),
  reminderHour: z.number().int().min(0).max(23).optional(),
  timezone: z.string().optional(),
});

export const telegramWebhookUpdateSchema = z.object({
  update_id: z.number(),
  message: z
    .object({
      message_id: z.number(),
      chat: z.object({
        id: z.number(),
        type: z.string(),
      }),
      text: z.string().optional(),
      from: z
        .object({
          id: z.number(),
          first_name: z.string(),
          username: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
});

