import { z } from 'zod';

export const startConversationSchema = z.object({
  customerId: z.string().min(1),
  customerName: z.string().optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1),
});

export const escalateToHumanSchema = z.object({
  reason: z.string().optional(),
});
