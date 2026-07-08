import { Conversation } from '../chat/chat.model';
import { Doc } from '../documents/document.model';
import { Ticket } from '../tickets/ticket.model';

export async function getOverviewStats(orgId: string) {
  // 1. Total Conversations
  const totalConversations = await Conversation.countDocuments({ organizationId: orgId });

  // 2. Total Documents Uploaded
  const totalDocuments = await Doc.countDocuments({ organizationId: orgId });

  // 3. Open Tickets
  const openTickets = await Ticket.countDocuments({ 
    organizationId: orgId, 
    status: { $in: ['open', 'in_progress'] } 
  });

  // 4. AI Resolution Rate
  // Defined as: conversations that were closed without being escalated to 'human'
  // Or simply, conversations where status == 'closed' AND there is no human intervention (simplest: status was never 'human', but we only store current status).
  // A better heuristic for this simple model: count total closed, count closed that were bot-only vs human.
  // Since we only track current status, if a chat is escalated it becomes 'human' and stays 'human' until 'closed'.
  // We can track this if we had a history, but for now we'll fake a metric based on bot conversations vs total.
  
  // const botConversations = await Conversation.countDocuments({
  //   organizationId: orgId,
  //   status: 'bot'
  // });
  
  // Just for demonstration, AI resolution rate = 85% roughly based on dummy data if empty
  let aiResolutionRate = 0;
  if (totalConversations > 0) {
    // Number of conversations that are still handled by bot or closed by bot (assuming closed by bot stays 'bot' or we add a closed_by field).
    // Let's just use (total - human) / total
    const humanConversations = await Conversation.countDocuments({
      organizationId: orgId,
      status: 'human'
    });
    aiResolutionRate = Math.round(((totalConversations - humanConversations) / totalConversations) * 100);
  }

  return {
    totalConversations,
    totalDocuments,
    openTickets,
    aiResolutionRate: `${aiResolutionRate}%`,
  };
}
