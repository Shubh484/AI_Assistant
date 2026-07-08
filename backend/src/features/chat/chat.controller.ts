import { Request, Response, NextFunction } from 'express';
import * as chatService from './chat.service';
import { ApiError } from '../../middleware/errorHandler';

// Customer endpoints (might be unauthenticated, using an org token/header in a real app)
// For simplicity, we assume the customer passes orgId in the URL or body
export async function initCustomerChat(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { orgId, customerId } = req.body;
    if (!orgId || !customerId) throw new ApiError(400, 'orgId and customerId are required');

    const conversation = await chatService.getConversation(orgId, customerId);
    res.json({ success: true, data: { conversation } });
  } catch (error) {
    next(error);
  }
}

export async function customerSendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { content, customerId } = req.body;
    const conversationId = req.params.conversationId;
    if (!content || !customerId) throw new ApiError(400, 'content and customerId are required');

    const message = await chatService.sendMessage(conversationId as string, 'customer', customerId, content);
    res.json({ success: true, data: { message } });
  } catch (error) {
    next(error);
  }
}

export async function customerEscalate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const conversationId = req.params.conversationId;
    const { reason } = req.body;
    const conversation = await chatService.escalateToHuman(conversationId as string, reason);
    res.json({ success: true, data: { conversation } });
  } catch (error) {
    next(error);
  }
}

export async function getChatHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const conversationId = req.params.conversationId;
    const messages = await chatService.getConversationHistory(conversationId as string);
    res.json({ success: true, data: { messages } });
  } catch (error) {
    next(error);
  }
}

// Agent endpoints (Authenticated)
export async function getActiveChats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const conversations = await chatService.getActiveConversations(req.user!.organizationId);
    res.json({ success: true, data: { conversations } });
  } catch (error) {
    next(error);
  }
}

export async function agentSendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { content } = req.body;
    const conversationId = req.params.conversationId;
    if (!content) throw new ApiError(400, 'content is required');

    const message = await chatService.sendMessage(conversationId as string, 'agent', req.user!.userId, content);
    res.json({ success: true, data: { message } });
  } catch (error) {
    next(error);
  }
}
