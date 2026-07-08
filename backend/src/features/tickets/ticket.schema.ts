import { z } from 'zod';

export const createTicketSchema = z.object({
  customerId: z.string().min(1),
  customerName: z.string().optional(),
  customerEmail: z.string().email().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  source: z.enum(['chat', 'email', 'web']),
  conversationId: z.string().optional(),
});

export const updateTicketSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  assignedTo: z.string().nullable().optional(),
});
