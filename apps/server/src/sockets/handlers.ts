import type { Server, Socket } from 'socket.io';
import {
  drawingStrokePayloadSchema,
  guessSubmitPayloadSchema,
  playerReadyPayloadSchema,
  playerReconnectPayloadSchema,
  roomCreatePayloadSchema,
  roomJoinPayloadSchema,
  roomSettingsUpdatePayloadSchema,
  roundActionPayloadSchema,
  wordSelectPayloadSchema,
  type AckError,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@zurta/shared';
import { EngineError, type GameEngine } from '../games/gameEngine.js';

const roomCreateByIp = new Map<string, number[]>();
const ROOM_CREATE_WINDOW_MS = 60_000;
const ROOM_CREATE_MAX_PER_WINDOW = 10;

function checkRoomCreateRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (roomCreateByIp.get(ip) ?? []).filter(
    (ts) => now - ts < ROOM_CREATE_WINDOW_MS,
  );
  if (recent.length >= ROOM_CREATE_MAX_PER_WINDOW) {
    roomCreateByIp.set(ip, recent);
    return false;
  }
  recent.push(now);
  roomCreateByIp.set(ip, recent);
  return true;
}

function toAckError(err: unknown): AckError {
  if (err instanceof EngineError) {
    return { ok: false, code: err.code, message: err.message };
  }
  return {
    ok: false,
    code: 'INTERNAL_ERROR',
    message: err instanceof Error ? err.message : 'Unexpected server error',
  };
}

export function registerSocketHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents>,
  engine: GameEngine,
): void {
  io.on('connection', (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
    const clientIp =
      (socket.handshake.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      socket.handshake.address ||
      'unknown';

    socket.on('room:create', async (rawPayload, callback) => {
      if (!checkRoomCreateRateLimit(clientIp)) {
        callback?.({
          ok: false,
          code: 'RATE_LIMITED',
          message: 'Too many rooms created recently. Please wait a minute.',
        });
        return;
      }

      const parsed = roomCreatePayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: parsed.error.issues[0]?.message ?? 'Invalid room payload',
        });
        return;
      }

      try {
        const { room, player, state } = await engine.createRoom({
          nickname: parsed.data.nickname,
          avatarColor: parsed.data.avatarColor,
          settings: parsed.data.settings,
          socketId: socket.id,
        });
        await socket.join(room.code);
        callback?.({
          ok: true,
          roomCode: room.code,
          playerId: player.id,
          sessionToken: player.sessionToken,
          state,
        });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('room:join', async (rawPayload, callback) => {
      const parsed = roomJoinPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: parsed.error.issues[0]?.message ?? 'Invalid join payload',
        });
        return;
      }

      try {
        const { room, player, state } = await engine.joinRoom({
          roomCode: parsed.data.roomCode,
          nickname: parsed.data.nickname,
          avatarColor: parsed.data.avatarColor,
          socketId: socket.id,
        });
        await socket.join(room.code);
        callback?.({
          ok: true,
          roomCode: room.code,
          playerId: player.id,
          sessionToken: player.sessionToken,
          state,
        });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('player:reconnect', async (rawPayload, callback) => {
      const parsed = playerReconnectPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: parsed.error.issues[0]?.message ?? 'Invalid reconnect payload',
        });
        return;
      }

      try {
        const { room, player, state } = await engine.reconnectPlayer({
          roomCode: parsed.data.roomCode,
          sessionToken: parsed.data.sessionToken,
          socketId: socket.id,
        });
        await socket.join(room.code);
        callback?.({
          ok: true,
          roomCode: room.code,
          playerId: player.id,
          sessionToken: player.sessionToken,
          state,
        });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('player:ready', (rawPayload, callback) => {
      const parsed = playerReadyPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: 'Invalid ready payload',
        });
        return;
      }
      try {
        engine.setPlayerReady(socket.id, parsed.data.ready);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('room:settings', async (rawPayload, callback) => {
      const parsed = roomSettingsUpdatePayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: 'Invalid settings payload',
        });
        return;
      }
      try {
        await engine.updateSettings(socket.id, parsed.data.settings);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('game:start', async (_rawPayload, callback) => {
      try {
        await engine.startGame(socket.id);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('word:select', async (rawPayload, callback) => {
      const parsed = wordSelectPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: 'Invalid word choice',
        });
        return;
      }
      try {
        await engine.selectWord(socket.id, parsed.data.wordId);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('drawing:stroke', (rawPayload) => {
      const parsed = drawingStrokePayloadSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      engine.addStroke(socket.id, parsed.data.roundId, parsed.data.stroke);
    });

    socket.on('drawing:undo', (rawPayload) => {
      const parsed = roundActionPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      engine.undoStroke(socket.id, parsed.data.roundId);
    });

    socket.on('drawing:clear', (rawPayload) => {
      const parsed = roundActionPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      engine.clearCanvas(socket.id, parsed.data.roundId);
    });

    socket.on('hint:reveal', (rawPayload, callback) => {
      const parsed = roundActionPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: 'Invalid roundId',
        });
        return;
      }
      try {
        engine.revealHint(socket.id, parsed.data.roundId);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('guess:submit', async (rawPayload, callback) => {
      const parsed = guessSubmitPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        callback?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: parsed.error.issues[0]?.message ?? 'Invalid guess',
        });
        return;
      }
      try {
        await engine.submitGuess(socket.id, parsed.data.roundId, parsed.data.text);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('game:rematch', async (_rawPayload, callback) => {
      try {
        await engine.rematch(socket.id);
        callback?.({ ok: true });
      } catch (err) {
        callback?.(toAckError(err));
      }
    });

    socket.on('disconnect', () => {
      void engine.handleDisconnect(socket.id);
    });
  });
}
