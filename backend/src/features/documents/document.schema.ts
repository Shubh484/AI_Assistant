import { z } from 'zod';

export const askQuestionSchema = z.object({
  question: z.string().min(2, 'Question must be at least 2 characters').max(1000, 'Question too long'),
});

export type AskQuestionInput = z.infer<typeof askQuestionSchema>;
