import { Ticket } from './ticket.model';
import { ApiError } from '../../middleware/errorHandler';
import { sendTicketCreatedEmail, sendTicketResolvedEmail } from '../../utils/email';

export async function createTicket(orgId: string, input: any) {
  const ticket = await Ticket.create({
    organizationId: orgId,
    ...input,
  });

  if (ticket.customerEmail) {
    sendTicketCreatedEmail(ticket.customerEmail, ticket.customerName || 'Customer', ticket._id.toString(), ticket.title);
  }

  return ticket;
}

export async function getTickets(orgId: string, filters: any = {}) {
  return Ticket.find({ organizationId: orgId, ...filters })
    .populate('assignedTo', 'name email avatar')
    .sort({ createdAt: -1 });
}

export async function getTicketById(orgId: string, ticketId: string) {
  const ticket = await Ticket.findOne({ _id: ticketId, organizationId: orgId })
    .populate('assignedTo', 'name email avatar');
  
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  return ticket;
}

export async function updateTicket(orgId: string, ticketId: string, updates: any) {
  // If assignedTo is explicitly set to null, remove the assignment
  if (updates.assignedTo === null) {
    updates.$unset = { assignedTo: 1 };
    delete updates.assignedTo;
  }

  const ticket = await Ticket.findOneAndUpdate(
    { _id: ticketId, organizationId: orgId },
    updates,
    { new: true }
  ).populate('assignedTo', 'name email avatar');

  if (!ticket) throw new ApiError(404, 'Ticket not found');

  if (updates.status === 'resolved' && ticket.customerEmail) {
    sendTicketResolvedEmail(ticket.customerEmail, ticket.customerName || 'Customer', ticket._id.toString(), ticket.title);
  }

  return ticket;
}

export async function deleteTicket(orgId: string, ticketId: string) {
  const ticket = await Ticket.findOneAndDelete({ _id: ticketId, organizationId: orgId });
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  return ticket;
}
