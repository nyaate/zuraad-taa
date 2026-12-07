import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@zurta/shared';
import { createRepository } from './db/repository.js';
import { GameEngine, type RoomBroadcaster } from './games/gameEngine.js';
import { registerSocketHandlers } from './sockets/handlers.js';
import { WordService } from './words/wordService.js';

const PORT = Number(process.env.PORT ?? 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:3000';

async function main() {
  const fastify = Fastify({ logger: true });

  await fastify.register(cors, {
    origin: CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  });

  const repository = await createRepository();
  const words = await repository.loadWords();
  const wordService = new WordService(words);

  const io = new Server<ClientToServerEvents, ServerToClientEvents>(fastify.server, {
    cors: {
      origin: CORS_ORIGIN.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  const broadcaster: RoomBroadcaster = {
    sendToPlayer(socketId, event, payload) {
      io.to(socketId).emit(event as keyof ServerToClientEvents, payload as never);
    },
    broadcastToRoom(roomCode, event, payload) {
      io.to(roomCode).emit(event as keyof ServerToClientEvents, payload as never);
    },
    broadcastExceptPlayer(roomCode, excludeSocketId, event, payload) {
      io.to(roomCode)
        .except(excludeSocketId)
        .emit(event as keyof ServerToClientEvents, payload as never);
    },
  };

  const engine = new GameEngine(repository, wordService, broadcaster);
  registerSocketHandlers(io, engine);

  fastify.get('/health', async () => ({
    status: 'ok',
    service: 'zurta-server',
    ...engine.getStats(),
  }));

  fastify.get('/api/words/count', async () => ({
    count: words.length,
  }));

  const cleanupInterval = setInterval(() => {
    engine.cleanupIdleRooms();
  }, 5 * 60 * 1000);

  const shutdown = async () => {
    clearInterval(cleanupInterval);
    engine.disposeAllTimers();
    await repository.close();
    await fastify.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await fastify.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`ZURTA game server listening on http://localhost:${PORT}`);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
