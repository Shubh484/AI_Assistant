import { Request, Response, NextFunction } from 'express';
import * as ticketService from './ticket.service';

export async function createTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ticket = await ticketService.createTicket(req.user!.organizationId, req.body);
    res.status(201).json({ success: true, data: { ticket } });
  } catch (error) {
    next(error);
  }
}

export async function getTickets(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Optional filters from query params
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.priority) filters.priority = req.query.priority;
    if (req.query.assignedTo) filters.assignedTo = req.query.assignedTo;

    const tickets = await ticketService.getTickets(req.user!.organizationId, filters);
    res.json({ success: true, data: { tickets } });
  } catch (error) {
    next(error);
  }
}

export async function getTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ticket = await ticketService.getTicketById(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, data: { ticket } });
  } catch (error) {
    next(error);
  }
}

export async function updateTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ticket = await ticketService.updateTicket(req.user!.organizationId, req.params.id as string, req.body);
    res.json({ success: true, data: { ticket } });
  } catch (error) {
    next(error);
  }
}

export async function deleteTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await ticketService.deleteTicket(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, message: 'Ticket deleted' });
  } catch (error) {
    next(error);
  }
}
