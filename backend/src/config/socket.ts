import { Server as SocketIOServer } from 'socket.io';
import { httpServer } from '../server';
import { env } from './env';

let io: SocketIOServer;

export function initSocket() {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join a room for a specific organization
    socket.on('join_org', (orgId: string) => {
      socket.join(`org_${orgId}`);
      console.log(`[Socket.IO] ${socket.id} joined org_${orgId}`);
    });

    // Join a specific conversation room
    socket.on('join_conversation', (conversationId: string) => {
      socket.join(`conv_${conversationId}`);
      console.log(`[Socket.IO] ${socket.id} joined conv_${conversationId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error('Socket.IO has not been initialized');
  }
  return io;
}
