import { z } from 'zod';

export const createNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  bodyMd: z.string().min(1, 'Note content cannot be empty'),
  problemId: z.string().cuid().optional(),
  topicId: z.string().cuid().optional(),
  snippets: z.record(z.string(), z.any()).optional(),
});

export const updateNoteSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  bodyMd: z.string().min(1).optional(),
  snippets: z.record(z.string(), z.any()).optional(),
});

