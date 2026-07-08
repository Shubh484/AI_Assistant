import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './features/auth/auth.routes';
import { organizationRouter } from './features/organizations/organization.routes';
import { teamRouter } from './features/teams/team.routes';
import { documentRouter } from './features/documents/document.routes';
import { chatRouter } from './features/chat/chat.routes';
import { ticketRouter } from './features/tickets/ticket.routes';
import { analyticsRouter } from './features/analytics/analytics.routes';
import { initSocket } from './config/socket';

const app = express();
const httpServer = createServer(app);
initSocket();

// ── Global Middleware ──────────────────────────────────────────
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Health Check ───────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'AI Assistant API is running', timestamp: new Date().toISOString() });
});

// ── Feature Routes ─────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/organizations', organizationRouter);
app.use('/api/teams', teamRouter);
app.use('/api/documents', documentRouter);
app.use('/api/chat', chatRouter);
app.use('/api/tickets', ticketRouter);
app.use('/api/analytics', analyticsRouter);

// ── Error Handler (must be last) ──────────────────────────────
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────
async function startServer(): Promise<void> {
  await connectDatabase();

  httpServer.listen(Number(env.PORT), () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
    console.log(`📊 Environment: ${env.NODE_ENV}`);
  });
}

startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});

export { app, httpServer };
