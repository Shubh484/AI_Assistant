import { Router } from 'express';
import * as ticketController from './ticket.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createTicketSchema, updateTicketSchema } from './ticket.schema';

export const ticketRouter = Router();

// All ticket routes require authentication
ticketRouter.use(authenticate);

ticketRouter.post('/', validate(createTicketSchema), ticketController.createTicket);
ticketRouter.get('/', ticketController.getTickets);
ticketRouter.get('/:id', ticketController.getTicket);
ticketRouter.patch('/:id', validate(updateTicketSchema), ticketController.updateTicket);
ticketRouter.delete('/:id', ticketController.deleteTicket);
