import { z } from 'zod';

export const updateOrganizationSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  logo: z.string().url().optional(),
  settings: z
    .object({
      aiSystemPrompt: z.string().max(2000).optional(),
      maxDocuments: z.number().int().min(1).max(500).optional(),
      chatGreeting: z.string().max(500).optional(),
    })
    .optional(),
});

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;
