import { Router } from 'express';
import * as chatController from './chat.controller';
import { authenticate } from '../../middleware/auth';

export const chatRouter = Router();

// Customer facing routes (No JWT required, but normally would need an org API key)
chatRouter.post('/init', chatController.initCustomerChat);
chatRouter.get('/:conversationId/messages', chatController.getChatHistory);
chatRouter.post('/:conversationId/messages', chatController.customerSendMessage);
chatRouter.post('/:conversationId/escalate', chatController.customerEscalate);

// Agent facing routes (Requires JWT)
const agentRouter = Router();
agentRouter.use(authenticate);
agentRouter.get('/active', chatController.getActiveChats);
agentRouter.post('/:conversationId/agent-message', chatController.agentSendMessage);

chatRouter.use('/agent', agentRouter);
