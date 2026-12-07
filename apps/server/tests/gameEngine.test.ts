import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { DEFAULT_WORD_BANK } from '@zurta/shared';
import { InMemoryRepository } from '../src/db/repository.js';
import { EngineError, GameEngine, type RoomBroadcaster } from '../src/games/gameEngine.js';
import { WordService } from '../src/words/wordService.js';

function createMockBroadcaster() {
  const sent: { socketId: string; event: string; payload: unknown }[] = [];
  const roomEvents: { roomCode: string; event: string; payload: unknown }[] = [];

  const broadcaster: RoomBroadcaster = {
    sendToPlayer(socketId, event, payload) {
      sent.push({ socketId, event, payload });
    },
    broadcastToRoom(roomCode, event, payload) {
      roomEvents.push({ roomCode, event, payload });
    },
    broadcastExceptPlayer(roomCode, _excludeSocketId, event, payload) {
      roomEvents.push({ roomCode, event, payload });
    },
  };

  return { broadcaster, sent, roomEvents };
}

describe('ZURTA GameEngine MVP scenarios (Section 11.2)', () => {
  let engine: GameEngine;

  beforeEach(() => {
    vi.useFakeTimers();
    const { broadcaster } = createMockBroadcaster();
    engine = new GameEngine(
      new InMemoryRepository(),
      new WordService(DEFAULT_WORD_BANK),
      broadcaster,
      {
        minPlayersToStart: 3,
        wordSelectTimeoutMs: 5_000,
        revealDurationMs: 2_000,
        guessCooldownMs: 0,
      },
    );
  });

  afterEach(() => {
    engine.disposeAllTimers();
    vi.useRealTimers();
  });

  it('creates a 6-char room and allows 3-10 players, rejecting 11th player', async () => {
    const host = await engine.createRoom({
      nickname: 'Anu',
      settings: { maxPlayers: 10 },
      socketId: 'sock-1',
    });
    expect(host.room.code).toMatch(/^[A-Z0-9]{6}$/);

    for (let i = 2; i <= 10; i++) {
      await engine.joinRoom({
        roomCode: host.room.code,
        nickname: `Player${i}`,
        socketId: `sock-${i}`,
      });
    }
    expect(host.room.players).toHaveLength(10);

    await expect(
      engine.joinRoom({
        roomCode: host.room.code,
        nickname: 'Player11',
        socketId: 'sock-11',
      }),
    ).rejects.toMatchObject({ code: 'ROOM_FULL' });
  });

  it('rejects invalid room codes', async () => {
    await expect(
      engine.joinRoom({
        roomCode: 'ZZZZZZ',
        nickname: 'Bataa',
        socketId: 'sock-x',
      }),
    ).rejects.toBeInstanceOf(EngineError);
  });

  it('keeps secret word hidden from guessers, awards scores once, and advances rounds', async () => {
    const { room, player: p1 } = await engine.createRoom({
      nickname: 'Host',
      settings: { rounds: 3, drawTimeSeconds: 60 },
      socketId: 's1',
    });
    const { player: p2 } = await engine.joinRoom({
      roomCode: room.code,
      nickname: 'Bold',
      socketId: 's2',
    });
    const { player: p3 } = await engine.joinRoom({
      roomCode: room.code,
      nickname: 'Sarnai',
      socketId: 's3',
    });

    await engine.startGame('s1');
    expect(room.phase).toBe('WORD_SELECTION');
    expect(room.drawerId).toBe(p1.id);

    // Drawer sees word choices, guessers do NOT
    expect(engine.toPublicState(room, p1.id).wordChoicesForDrawer).toHaveLength(3);
    expect(engine.toPublicState(room, p2.id).wordChoicesForDrawer).toBeUndefined();

    const chosen = room.wordChoices[0];
    await engine.selectWord('s1', chosen.id);
    expect(room.phase).toBe('GUESSING');
    expect(engine.toPublicState(room, p2.id).selectedWordForDrawer).toBeUndefined();

    // Guesser 2 guesses in Mongolian (case-insensitive)
    const g2 = await engine.submitGuess('s2', room.roundId!, chosen.mn.display.toLowerCase());
    expect(g2.correct).toBe(true);
    expect(p2.score).toBeGreaterThanOrEqual(100);

    // Duplicate correct answer is blocked
    await expect(
      engine.submitGuess('s2', room.roundId!, chosen.en.display),
    ).rejects.toMatchObject({ code: 'ALREADY_GUESSED' });

    // Guesser 3 guesses in English -> all guessed -> round reveals immediately
    const g3 = await engine.submitGuess('s3', room.roundId!, chosen.en.display);
    expect(g3.correct).toBe(true);
    expect(p3.score).toBeGreaterThanOrEqual(100);
    expect(room.phase).toBe('REVEAL');
    expect(p1.score).toBe(400); // 2 * 100 + 200 all-guessed bonus
  });

  it('migrates host on disconnect and supports reconnection with sessionToken', async () => {
    const { room, player: host } = await engine.createRoom({
      nickname: 'Host',
      socketId: 's1',
    });
    const { player: p2 } = await engine.joinRoom({
      roomCode: room.code,
      nickname: 'Naraa',
      socketId: 's2',
    });

    await engine.handleDisconnect('s1');
    expect(host.connected).toBe(false);
    expect(p2.isHost).toBe(true);
    expect(room.hostId).toBe(p2.id);

    const reconnected = await engine.reconnectPlayer({
      roomCode: room.code,
      sessionToken: host.sessionToken,
      socketId: 's1-new',
    });
    expect(reconnected.player.connected).toBe(true);
    expect(reconnected.player.id).toBe(host.id);
  });

  it('ends round when server timer reaches zero', async () => {
    const { room } = await engine.createRoom({
      nickname: 'Host',
      settings: { drawTimeSeconds: 45 },
      socketId: 's1',
    });
    await engine.joinRoom({ roomCode: room.code, nickname: 'P2', socketId: 's2' });
    await engine.joinRoom({ roomCode: room.code, nickname: 'P3', socketId: 's3' });

    await engine.startGame('s1');
    await engine.selectWord('s1', room.wordChoices[0].id);
    expect(room.phase).toBe('GUESSING');

    await vi.advanceTimersByTimeAsync(45_000);
    expect(room.phase).toBe('REVEAL');
  });
});
