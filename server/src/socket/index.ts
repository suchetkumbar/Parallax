import { Server, Socket } from 'socket.io';
import { verifyToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';

export function setupSocketIO(io: Server) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      (socket as any).userId = verifyToken(token);
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: Socket & { userId?: string }) => {
    const userId = socket.userId!;

    console.log(`User ${userId} connected`);

    // Join user room
    socket.join(`user:${userId}`);

    // Subscribe to timeline
    // Only the timeline's owner may receive its live updates
    socket.on('subscribe-timeline', async (timelineId: unknown) => {
      if (typeof timelineId !== 'string') return;
      try {
        const owned = await prisma.timeline.findFirst({
          where: { id: timelineId, userId },
          select: { id: true },
        });
        if (owned) {
          socket.join(`timeline:${timelineId}`);
        }
      } catch (error) {
        console.error('Subscribe timeline error:', error);
      }
    });

    // Unsubscribe from timeline
    socket.on('unsubscribe-timeline', (timelineId: string) => {
      socket.leave(`timeline:${timelineId}`);
    });

    socket.on('disconnect', () => {
      console.log(`User ${userId} disconnected`);
    });
  });
}
