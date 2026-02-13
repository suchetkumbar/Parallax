import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

export function setupSocketIO(io: Server) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      (socket as any).userId = decoded.userId;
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
    socket.on('subscribe-timeline', (timelineId: string) => {
      socket.join(`timeline:${timelineId}`);
      console.log(`User ${userId} subscribed to timeline ${timelineId}`);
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
