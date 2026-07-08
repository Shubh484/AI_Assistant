import { Conversation, Message } from './chat.model';
import { Organization } from '../organizations/organization.model';
import { Ticket } from '../tickets/ticket.model';
import { askQuestion } from '../documents/document.service';
import { getIO } from '../../config/socket';
import { ApiError } from '../../middleware/errorHandler';

export async function getConversation(orgId: string, customerId: string) {
  let conversation = await Conversation.findOne({
    organizationId: orgId,
    customerId,
    status: { $in: ['bot', 'human'] }, // Find active conversation
  });

  if (!conversation) {
    const org = await Organization.findById(orgId);
    if (!org) throw new ApiError(404, 'Organization not found');

    conversation = await Conversation.create({
      organizationId: orgId,
      customerId,
      status: 'bot',
    });

    // Add initial greeting from bot
    // const greeting = await Message.create({
    //   conversationId: conversation._id,
    //   senderType: 'bot',
    //   content: org.settings.chatGreeting || 'Hi! How can I help you today?',
    // });

    // Emit to agents dashboard
    const io = getIO();
    io.to(`org_${orgId}`).emit('new_conversation', conversation);
  }

  return conversation;
}

export async function getConversationHistory(conversationId: string) {
  return Message.find({ conversationId }).sort({ createdAt: 1 });
}

export async function sendMessage(conversationId: string, senderType: 'customer' | 'agent', senderId: string, content: string) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw new ApiError(404, 'Conversation not found');
  if (conversation.status === 'closed') throw new ApiError(400, 'Conversation is closed');

  // Save the user/agent message
  const message = await Message.create({
    conversationId,
    senderType,
    senderId,
    content,
  });

  const io = getIO();
  io.to(`conv_${conversationId}`).emit('new_message', message);
  io.to(`org_${conversation.organizationId}`).emit('conversation_updated', conversationId);

  // If customer sent it and bot is active, bot replies
  if (senderType === 'customer' && conversation.status === 'bot') {
    // We don't await this so the customer gets their message ACK immediately
    processBotReply(conversation._id.toString(), conversation.organizationId.toString(), content).catch(console.error);
  }

  return message;
}

async function processBotReply(conversationId: string, orgId: string, userMessage: string) {
  try {
    const aiResponse = await askQuestion(orgId, userMessage);
    console.log('[DEBUG] askQuestion response keys:', Object.keys(aiResponse));
    console.log('[DEBUG] aiResponse.answer:', JSON.stringify(aiResponse.answer));
    console.log('[DEBUG] aiResponse.sources length:', aiResponse.sources?.length);

    const botMessage = await Message.create({
      conversationId,
      senderType: 'bot',
      content: aiResponse.answer || "I couldn't find a relevant answer in the uploaded documents.",
      sources: aiResponse.sources,
    });

    const io = getIO();
    io.to(`conv_${conversationId}`).emit('new_message', botMessage);
  } catch (error) {
    console.error('Bot reply error:', error);
    // Fallback message
    const botMessage = await Message.create({
      conversationId,
      senderType: 'bot',
      content: "I'm having trouble connecting to my knowledge base right now. Let me connect you with a human agent.",
    });
    
    // Auto escalate
    await Conversation.findByIdAndUpdate(conversationId, { status: 'human' });

    const io = getIO();
    io.to(`conv_${conversationId}`).emit('new_message', botMessage);
    io.to(`org_${orgId}`).emit('conversation_escalated', conversationId);
  }
}

export async function escalateToHuman(conversationId: string, reason?: string) {
  const conversation = await Conversation.findByIdAndUpdate(
    conversationId,
    { status: 'human' },
    { new: true }
  );

  if (!conversation) throw new ApiError(404, 'Conversation not found');

  const message = await Message.create({
    conversationId,
    senderType: 'bot',
    content: reason ? `Transferring to an agent. Reason: ${reason}` : 'An agent will be with you shortly.',
  });

  // Auto-create a ticket for this escalation
  await Ticket.create({
    organizationId: conversation.organizationId,
    customerId: conversation.customerId,
    customerName: conversation.customerName || `Customer ${conversation.customerId.substring(0,6)}`,
    title: `Chat Escalation: ${conversation.customerName || conversation.customerId.substring(0,6)}`,
    description: reason ? `User requested human agent. Reason: ${reason}` : 'User requested human agent.',
    status: 'open',
    priority: 'high',
    source: 'chat',
    conversationId: conversation._id,
  });

  const io = getIO();
  io.to(`conv_${conversationId}`).emit('new_message', message);
  io.to(`org_${conversation.organizationId}`).emit('conversation_escalated', conversation);

  return conversation;
}

export async function getActiveConversations(orgId: string) {
  return Conversation.find({ organizationId: orgId, status: { $ne: 'closed' } })
    .sort({ updatedAt: -1 });
}
