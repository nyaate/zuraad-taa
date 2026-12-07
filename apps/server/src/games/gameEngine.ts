import crypto from 'node:crypto';
import {
  AVATAR_COLORS,
  buildMaskedWordHint,
  isGuessCorrect,
  type DrawStroke,
  type GuessMessage,
  type HintInfo,
  type PlayerResultEntry,
  type RoomPublicState,
  type RoomSettings,
  type RoundRecap,
  type RoundTimer,
  type WordChoicePublic,
} from '@zurta/shared';
import type { GameRepository } from '../db/repository.js';
import {
  createInternalRoom,
  type InternalPlayer,
  type InternalRoom,
} from '../rooms/roomManager.js';
import { calculateDrawerPoints, calculateGuesserPoints } from '../scoring/calculator.js';
import { WordService } from '../words/wordService.js';

export interface RoomBroadcaster {
  sendToPlayer(socketId: string, event: string, payload: unknown): void;
  broadcastToRoom(roomCode: string, event: string, payload: unknown): void;
  broadcastExceptPlayer(roomCode: string, excludeSocketId: string, event: string, payload: unknown): void;
}

export interface EngineOptions {
  minPlayersToStart?: number;
  wordSelectTimeoutMs?: number;
  revealDurationMs?: number;
  guessCooldownMs?: number;
}

export class EngineError extends Error {
  constructor(
    public readonly code:
      | 'INVALID_PAYLOAD'
      | 'ROOM_NOT_FOUND'
      | 'ROOM_FULL'
      | 'GAME_ALREADY_STARTED'
      | 'NOT_HOST'
      | 'NOT_ENOUGH_PLAYERS'
      | 'NOT_DRAWER'
      | 'INVALID_PHASE'
      | 'INVALID_WORD'
      | 'RATE_LIMITED'
      | 'ALREADY_GUESSED'
      | 'UNAUTHORIZED'
      | 'INTERNAL_ERROR',
    message: string,
  ) {
    super(message);
  }
}

export class GameEngine {
  private readonly rooms = new Map<string, InternalRoom>(); // code -> room
  private readonly socketToPlayer = new Map<string, { roomCode: string; playerId: string }>();
  private readonly minPlayersToStart: number;
  private readonly wordSelectTimeoutMs: number;
  private readonly revealDurationMs: number;
  private readonly guessCooldownMs: number;

  constructor(
    private readonly repository: GameRepository,
    private readonly wordService: WordService,
    private readonly broadcaster: RoomBroadcaster,
    options: EngineOptions = {},
  ) {
    this.minPlayersToStart = options.minPlayersToStart ?? 3;
    this.wordSelectTimeoutMs = options.wordSelectTimeoutMs ?? 15_000;
    this.revealDurationMs = options.revealDurationMs ?? 5_000;
    this.guessCooldownMs = options.guessCooldownMs ?? 350;
  }

  getStats() {
    let activePlayers = 0;
    for (const room of this.rooms.values()) {
      activePlayers += room.players.filter((p) => p.connected).length;
    }
    return {
      rooms: this.rooms.size,
      activePlayers,
      persistence: this.repository.mode,
    };
  }

  getRoomByCode(code: string): InternalRoom | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  getSocketIdentity(socketId: string) {
    return this.socketToPlayer.get(socketId);
  }

  async createRoom(params: {
    nickname: string;
    avatarColor?: string;
    settings?: Partial<RoomSettings>;
    socketId: string;
  }): Promise<{ room: InternalRoom; player: InternalPlayer; state: RoomPublicState }> {
    const existingCodes = new Set(this.rooms.keys());
    const { room, host } = createInternalRoom({
      ...params,
      existingCodes,
    });

    this.rooms.set(room.code, room);
    this.socketToPlayer.set(params.socketId, { roomCode: room.code, playerId: host.id });

    await this.repository.saveRoom({
      id: room.id,
      code: room.code,
      hostId: room.hostId,
      status: room.phase,
      settings: room.settings,
    });
    await this.repository.upsertPlayer({
      id: host.id,
      roomId: room.id,
      nickname: host.nickname,
      avatarColor: host.avatarColor,
      score: host.score,
      connected: host.connected,
      sessionToken: host.sessionToken,
    });

    return {
      room,
      player: host,
      state: this.toPublicState(room, host.id),
    };
  }

  async joinRoom(params: {
    roomCode: string;
    nickname: string;
    avatarColor?: string;
    socketId: string;
  }): Promise<{ room: InternalRoom; player: InternalPlayer; state: RoomPublicState }> {
    const room = this.rooms.get(params.roomCode.toUpperCase());
    if (!room || room.phase === 'CLOSED') {
      throw new EngineError('ROOM_NOT_FOUND', 'Room not found or already closed');
    }
    if (room.phase !== 'LOBBY' && room.phase !== 'WAITING') {
      throw new EngineError('GAME_ALREADY_STARTED', 'Game has already started in this room');
    }
    if (room.players.length >= room.settings.maxPlayers) {
      throw new EngineError('ROOM_FULL', 'Room has reached its player limit');
    }

    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const color =
      params.avatarColor ?? AVATAR_COLORS[room.players.length % AVATAR_COLORS.length];

    const player: InternalPlayer = {
      id: playerId,
      nickname: params.nickname,
      avatarColor: color,
      score: 0,
      roundScore: 0,
      correctGuessesTotal: 0,
      ready: false,
      connected: true,
      isHost: false,
      hasGuessedCorrectly: false,
      sessionToken,
      socketId: params.socketId,
      lastGuessAt: 0,
    };

    room.players.push(player);
    room.lastActivityAt = Date.now();
    this.socketToPlayer.set(params.socketId, { roomCode: room.code, playerId: player.id });

    await this.repository.upsertPlayer({
      id: player.id,
      roomId: room.id,
      nickname: player.nickname,
      avatarColor: player.avatarColor,
      score: player.score,
      connected: player.connected,
      sessionToken: player.sessionToken,
    });

    this.broadcastRoomState(room);
    return {
      room,
      player,
      state: this.toPublicState(room, player.id),
    };
  }

  async reconnectPlayer(params: {
    roomCode: string;
    sessionToken: string;
    socketId: string;
  }): Promise<{ room: InternalRoom; player: InternalPlayer; state: RoomPublicState }> {
    const room = this.rooms.get(params.roomCode.toUpperCase());
    if (!room || room.phase === 'CLOSED') {
      throw new EngineError('ROOM_NOT_FOUND', 'Room not found');
    }

    const player = room.players.find((p) => p.sessionToken === params.sessionToken);
    if (!player) {
      throw new EngineError('UNAUTHORIZED', 'Invalid session token for this room');
    }

    if (player.socketId && player.socketId !== params.socketId) {
      this.socketToPlayer.delete(player.socketId);
    }

    player.socketId = params.socketId;
    player.connected = true;
    room.lastActivityAt = Date.now();
    this.socketToPlayer.set(params.socketId, { roomCode: room.code, playerId: player.id });

    await this.repository.upsertPlayer({
      id: player.id,
      roomId: room.id,
      nickname: player.nickname,
      avatarColor: player.avatarColor,
      score: player.score,
      connected: true,
      sessionToken: player.sessionToken,
    });

    this.broadcastRoomState(room);
    return {
      room,
      player,
      state: this.toPublicState(room, player.id),
    };
  }

  async handleDisconnect(socketId: string): Promise<void> {
    const identity = this.socketToPlayer.get(socketId);
    if (!identity) return;
    this.socketToPlayer.delete(socketId);

    const room = this.rooms.get(identity.roomCode);
    if (!room) return;

    const player = room.players.find((p) => p.id === identity.playerId);
    if (!player) return;

    // Ignore stale socket disconnect if player already reconnected on a newer socket
    if (player.socketId !== socketId) return;

    player.connected = false;
    player.socketId = null;
    room.lastActivityAt = Date.now();

    // Host migration if host left
    if (player.isHost) {
      const nextHost = room.players.find((p) => p.connected && p.id !== player.id);
      if (nextHost) {
        player.isHost = false;
        nextHost.isHost = true;
        nextHost.ready = true;
        room.hostId = nextHost.id;
        await this.repository.updateRoom({
          id: room.id,
          status: room.phase,
          hostId: room.hostId,
          settings: room.settings,
        });
      }
    }

    await this.repository.upsertPlayer({
      id: player.id,
      roomId: room.id,
      nickname: player.nickname,
      avatarColor: player.avatarColor,
      score: player.score,
      connected: false,
      sessionToken: player.sessionToken,
    });

    // If active drawer disconnected mid-round, end the round cleanly
    if (
      room.drawerId === player.id &&
      (room.phase === 'WORD_SELECTION' || room.phase === 'DRAWING' || room.phase === 'GUESSING')
    ) {
      await this.endRound(room);
      return;
    }

    // If all remaining connected guessers already guessed, end round
    if (room.phase === 'GUESSING' && this.allActiveGuessersGuessed(room)) {
      await this.endRound(room);
      return;
    }

    this.broadcastRoomState(room);
  }

  setPlayerReady(socketId: string, ready: boolean): void {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'LOBBY') {
      throw new EngineError('INVALID_PHASE', 'Ready state can only change in lobby');
    }
    player.ready = ready;
    room.lastActivityAt = Date.now();
    this.broadcastRoomState(room);
  }

  async updateSettings(socketId: string, partial: Partial<RoomSettings>): Promise<void> {
    const { room, player } = this.requireSocketContext(socketId);
    if (!player.isHost) {
      throw new EngineError('NOT_HOST', 'Only the host can change room settings');
    }
    if (room.phase !== 'LOBBY') {
      throw new EngineError('INVALID_PHASE', 'Settings can only change in lobby');
    }

    room.settings = { ...room.settings, ...partial };
    room.totalRounds = room.settings.rounds;
    room.hints.maxHints = room.settings.maxHints;
    room.lastActivityAt = Date.now();

    await this.repository.updateRoom({
      id: room.id,
      status: room.phase,
      hostId: room.hostId,
      settings: room.settings,
    });

    this.broadcastRoomState(room);
  }

  async startGame(socketId: string): Promise<void> {
    const { room, player } = this.requireSocketContext(socketId);
    if (!player.isHost) {
      throw new EngineError('NOT_HOST', 'Only the host can start the game');
    }
    if (room.phase !== 'LOBBY') {
      throw new EngineError('INVALID_PHASE', 'Game has already started');
    }

    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length < this.minPlayersToStart) {
      throw new EngineError(
        'NOT_ENOUGH_PLAYERS',
        `At least ${this.minPlayersToStart} connected players are required to start`,
      );
    }

    room.gameId = crypto.randomUUID();
    room.currentRound = 0;
    room.totalRounds = room.settings.rounds;
    room.usedWordIds.clear();
    room.recaps = [];
    room.leaderboard = [];
    room.drawerOrder = connectedPlayers.map((p) => p.id);
    room.drawerCursor = 0;

    for (const p of room.players) {
      p.score = 0;
      p.roundScore = 0;
      p.correctGuessesTotal = 0;
      p.hasGuessedCorrectly = false;
    }

    await this.repository.createGame({
      id: room.gameId,
      roomId: room.id,
      mode: room.settings.mode,
      round: 1,
    });

    await this.beginNextRound(room);
  }

  async selectWord(socketId: string, wordId: string): Promise<void> {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'WORD_SELECTION') {
      throw new EngineError('INVALID_PHASE', 'Not currently selecting a word');
    }
    if (room.drawerId !== player.id) {
      throw new EngineError('NOT_DRAWER', 'Only the current drawer can select the word');
    }
    const chosen = room.wordChoices.find((w) => w.id === wordId);
    if (!chosen) {
      throw new EngineError('INVALID_WORD', 'Word is not in the offered choices');
    }

    await this.activateWordAndStartDrawing(room, chosen);
  }

  addStroke(socketId: string, roundId: string, stroke: DrawStroke): void {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'GUESSING' && room.phase !== 'DRAWING') return;
    if (room.drawerId !== player.id || room.roundId !== roundId) return;

    if (room.strokes.push(stroke)) {
      room.lastActivityAt = Date.now();
      this.broadcaster.broadcastExceptPlayer(room.code, socketId, 'drawing:update', {
        roundId,
        action: 'stroke',
        stroke,
      });
    }
  }

  undoStroke(socketId: string, roundId: string): void {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'GUESSING' && room.phase !== 'DRAWING') return;
    if (room.drawerId !== player.id || room.roundId !== roundId) return;

    room.strokes.undo();
    room.lastActivityAt = Date.now();
    this.broadcaster.broadcastToRoom(room.code, 'drawing:update', {
      roundId,
      action: 'undo',
      strokes: room.strokes.snapshot(),
    });
  }

  clearCanvas(socketId: string, roundId: string): void {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'GUESSING' && room.phase !== 'DRAWING') return;
    if (room.drawerId !== player.id || room.roundId !== roundId) return;

    room.strokes.clear();
    room.lastActivityAt = Date.now();
    this.broadcaster.broadcastToRoom(room.code, 'drawing:update', {
      roundId,
      action: 'clear',
      strokes: [],
    });
  }

  revealHint(socketId: string, roundId: string): HintInfo {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'GUESSING') {
      throw new EngineError('INVALID_PHASE', 'Hints can only be revealed while guessing');
    }
    if (room.drawerId !== player.id || room.roundId !== roundId) {
      throw new EngineError('NOT_DRAWER', 'Only the drawer can reveal a hint');
    }
    if (!room.selectedWord || room.hints.revealedCount >= room.settings.maxHints) {
      throw new EngineError('INVALID_PHASE', 'No more hints available this round');
    }

    room.hints.revealedCount += 1;
    if (room.hints.revealedCount >= 1) {
      room.hints.category = room.selectedWord.category;
    }
    if (room.hints.revealedCount >= 2) {
      room.hints.maskedWord = buildMaskedWordHint(room.selectedWord, room.settings.language);
    }

    this.broadcaster.broadcastToRoom(room.code, 'hint:update', room.hints);
    return room.hints;
  }

  async submitGuess(socketId: string, roundId: string, rawText: string): Promise<{ correct: boolean }> {
    const { room, player } = this.requireSocketContext(socketId);
    if (room.phase !== 'GUESSING' || room.roundId !== roundId || !room.selectedWord) {
      throw new EngineError('INVALID_PHASE', 'Not currently accepting guesses');
    }
    if (room.drawerId === player.id) {
      throw new EngineError('NOT_DRAWER', 'Drawer cannot submit guesses');
    }
    if (player.hasGuessedCorrectly) {
      throw new EngineError('ALREADY_GUESSED', 'You already guessed correctly this round');
    }

    const now = Date.now();
    if (now - player.lastGuessAt < this.guessCooldownMs) {
      throw new EngineError('RATE_LIMITED', 'Slow down! Wait a moment between guesses');
    }
    player.lastGuessAt = now;
    room.lastActivityAt = now;

    const correct = isGuessCorrect(rawText, room.selectedWord);
    let pointsAwarded = 0;

    if (correct) {
      const startedAt = room.timer?.startedAt ?? now;
      pointsAwarded = calculateGuesserPoints(startedAt, now);
      player.hasGuessedCorrectly = true;
      player.roundScore += pointsAwarded;
      player.score += pointsAwarded;
      player.correctGuessesTotal += 1;

      await this.repository.upsertPlayer({
        id: player.id,
        roomId: room.id,
        nickname: player.nickname,
        avatarColor: player.avatarColor,
        score: player.score,
        connected: player.connected,
        sessionToken: player.sessionToken,
      });
    }

    await this.repository.recordGuess({
      roundId,
      playerId: player.id,
      answer: rawText,
      correct,
      pointsAwarded,
    });

    const msg: GuessMessage = {
      id: crypto.randomUUID(),
      playerId: player.id,
      nickname: player.nickname,
      text: correct ? '' : rawText,
      correct,
      pointsAwarded,
      isSystem: correct,
      createdAt: now,
    };

    room.guesses.push(msg);
    if (room.guesses.length > 80) {
      room.guesses.shift();
    }

    this.broadcaster.broadcastToRoom(room.code, 'guess:result', {
      message: msg,
      playerScore: player.score,
    });

    if (correct && this.allActiveGuessersGuessed(room)) {
      await this.endRound(room);
    } else if (correct) {
      this.broadcastRoomState(room);
    }

    return { correct };
  }

  async rematch(socketId: string): Promise<void> {
    const { room, player } = this.requireSocketContext(socketId);
    if (!player.isHost) {
      throw new EngineError('NOT_HOST', 'Only the host can start a rematch');
    }
    if (room.phase !== 'RESULTS') {
      throw new EngineError('INVALID_PHASE', 'Rematch is only available from results');
    }

    this.clearRoomTimer(room);
    room.phase = 'LOBBY';
    room.currentRound = 0;
    room.roundId = null;
    room.drawerId = null;
    room.selectedWord = null;
    room.wordChoices = [];
    room.revealedWord = null;
    room.timer = null;
    room.strokes.clear();
    room.guesses = [];
    room.hints = { revealedCount: 0, maxHints: room.settings.maxHints };
    room.recaps = [];
    room.leaderboard = [];

    for (const p of room.players) {
      p.score = 0;
      p.roundScore = 0;
      p.correctGuessesTotal = 0;
      p.hasGuessedCorrectly = false;
      p.ready = p.isHost;
    }

    await this.repository.updateRoom({
      id: room.id,
      status: room.phase,
      hostId: room.hostId,
      settings: room.settings,
    });

    this.broadcastRoomState(room);
  }

  cleanupIdleRooms(maxIdleMs = 30 * 60 * 1000): number {
    const now = Date.now();
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      const hasConnected = room.players.some((p) => p.connected);
      if (!hasConnected && now - room.lastActivityAt > maxIdleMs) {
        this.clearRoomTimer(room);
        room.phase = 'CLOSED';
        this.rooms.delete(code);
        removed += 1;
      }
    }
    return removed;
  }

  disposeAllTimers(): void {
    for (const room of this.rooms.values()) {
      this.clearRoomTimer(room);
    }
  }

  private async beginNextRound(room: InternalRoom): Promise<void> {
    this.clearRoomTimer(room);
    room.currentRound += 1;
    room.roundId = crypto.randomUUID();
    room.phase = 'WORD_SELECTION';
    room.strokes.clear();
    room.guesses = [];
    room.selectedWord = null;
    room.revealedWord = null;
    room.hints = { revealedCount: 0, maxHints: room.settings.maxHints };

    for (const p of room.players) {
      p.roundScore = 0;
      p.hasGuessedCorrectly = false;
    }

    // Pick next connected drawer
    const connectedIds = room.players.filter((p) => p.connected).map((p) => p.id);
    if (connectedIds.length < 2) {
      await this.finishGame(room);
      return;
    }

    let drawerId: string | null = null;
    for (let i = 0; i < room.drawerOrder.length; i++) {
      const candidate = room.drawerOrder[(room.drawerCursor + i) % room.drawerOrder.length];
      if (connectedIds.includes(candidate)) {
        drawerId = candidate;
        room.drawerCursor = (room.drawerCursor + i + 1) % room.drawerOrder.length;
        break;
      }
    }
    room.drawerId = drawerId ?? connectedIds[0];

    room.wordChoices = this.wordService.pickChoices(
      room.settings.difficulty,
      room.usedWordIds,
      3,
    );

    const now = Date.now();
    const timer: RoundTimer = {
      startedAt: now,
      endsAt: now + this.wordSelectTimeoutMs,
      durationSeconds: Math.round(this.wordSelectTimeoutMs / 1000),
      serverTime: now,
    };
    room.timer = timer;

    if (room.gameId) {
      await this.repository.updateGame({
        id: room.gameId,
        status: 'ACTIVE',
        round: room.currentRound,
      });
      await this.repository.createRound({
        id: room.roundId,
        gameId: room.gameId,
        roundNumber: room.currentRound,
        wordId: null,
        drawerId: room.drawerId,
      });
    }

    const publicChoices: WordChoicePublic[] = this.wordService.toPublicChoices(room.wordChoices);
    for (const p of room.players) {
      if (!p.socketId) continue;
      this.broadcaster.sendToPlayer(p.socketId, 'round:start', {
        roundId: room.roundId,
        roundNumber: room.currentRound,
        totalRounds: room.totalRounds,
        drawerId: room.drawerId,
        timer,
        ...(p.id === room.drawerId ? { wordChoices: publicChoices } : {}),
      });
    }
    this.broadcastRoomState(room);

    room.activeTimerHandle = setTimeout(() => {
      if (room.phase === 'WORD_SELECTION' && room.wordChoices[0]) {
        void this.activateWordAndStartDrawing(room, room.wordChoices[0]);
      }
    }, this.wordSelectTimeoutMs);
  }

  private async activateWordAndStartDrawing(room: InternalRoom, word: InternalRoom['wordChoices'][number]): Promise<void> {
    this.clearRoomTimer(room);
    room.selectedWord = word;
    room.usedWordIds.add(word.id);
    room.phase = 'GUESSING';

    const now = Date.now();
    const durationMs = room.settings.drawTimeSeconds * 1000;
    const timer: RoundTimer = {
      startedAt: now,
      endsAt: now + durationMs,
      durationSeconds: room.settings.drawTimeSeconds,
      serverTime: now,
    };
    room.timer = timer;

    if (room.roundId) {
      await this.repository.updateRoundWord({
        id: room.roundId,
        wordId: word.id,
      });
    }

    this.broadcaster.broadcastToRoom(room.code, 'timer:update', timer);
    this.broadcastRoomState(room);

    room.activeTimerHandle = setTimeout(() => {
      if (room.phase === 'GUESSING') {
        void this.endRound(room);
      }
    }, durationMs);
  }

  private async endRound(room: InternalRoom): Promise<void> {
    if (room.phase === 'REVEAL' || room.phase === 'RESULTS' || room.phase === 'LOBBY') {
      return;
    }
    this.clearRoomTimer(room);
    room.phase = 'REVEAL';

    const chosenWord = room.selectedWord ?? room.wordChoices[0] ?? null;
    room.revealedWord = chosenWord
      ? { mn: chosenWord.mn.display, en: chosenWord.en.display }
      : null;

    const drawer = room.players.find((p) => p.id === room.drawerId);
    const activeGuessers = room.players.filter(
      (p) => p.connected && p.id !== room.drawerId,
    );
    const correctGuessersCount = room.players.filter(
      (p) => p.id !== room.drawerId && p.hasGuessedCorrectly,
    ).length;

    if (drawer) {
      const drawerPoints = calculateDrawerPoints({
        correctGuessersCount,
        totalGuessersCount: activeGuessers.length,
        hintsRevealed: room.hints.revealedCount,
      });
      drawer.roundScore += drawerPoints;
      drawer.score += drawerPoints;
      await this.repository.upsertPlayer({
        id: drawer.id,
        roomId: room.id,
        nickname: drawer.nickname,
        avatarColor: drawer.avatarColor,
        score: drawer.score,
        connected: drawer.connected,
        sessionToken: drawer.sessionToken,
      });
    }

    if (chosenWord) {
      const recap: RoundRecap = {
        roundNumber: room.currentRound,
        drawerId: room.drawerId ?? '',
        drawerNickname: drawer?.nickname ?? 'Drawer',
        wordMn: chosenWord.mn.display,
        wordEn: chosenWord.en.display,
        strokes: room.strokes.snapshot(),
        correctGuessersCount,
      };
      room.recaps.push(recap);
    }

    if (room.roundId) {
      await this.repository.finishRound({
        id: room.roundId,
        drawerId: room.drawerId,
        strokes: room.strokes.snapshot(),
      });
    }

    const now = Date.now();
    room.timer = {
      startedAt: now,
      endsAt: now + this.revealDurationMs,
      durationSeconds: Math.round(this.revealDurationMs / 1000),
      serverTime: now,
    };

    this.broadcaster.broadcastToRoom(room.code, 'round:reveal', {
      roundId: room.roundId ?? '',
      word: room.revealedWord ?? { mn: '', en: '' },
      roundScores: room.players.map((p) => ({
        playerId: p.id,
        nickname: p.nickname,
        delta: p.roundScore,
        total: p.score,
      })),
    });
    this.broadcastRoomState(room);

    room.activeTimerHandle = setTimeout(() => {
      if (room.currentRound >= room.totalRounds) {
        void this.finishGame(room);
      } else {
        void this.beginNextRound(room);
      }
    }, this.revealDurationMs);
  }

  private async finishGame(room: InternalRoom): Promise<void> {
    this.clearRoomTimer(room);
    room.phase = 'RESULTS';
    room.timer = null;

    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const leaderboard: PlayerResultEntry[] = sorted.map((p, index) => ({
      playerId: p.id,
      nickname: p.nickname,
      avatarColor: p.avatarColor,
      score: p.score,
      rank: index + 1,
      correctGuesses: p.correctGuessesTotal,
    }));
    room.leaderboard = leaderboard;

    if (room.gameId) {
      await this.repository.updateGame({
        id: room.gameId,
        status: 'FINISHED',
        round: room.currentRound,
        ended: true,
      });
      await this.repository.saveResults({
        gameId: room.gameId,
        leaderboard,
      });
    }

    await this.repository.updateRoom({
      id: room.id,
      status: room.phase,
      hostId: room.hostId,
      settings: room.settings,
    });

    this.broadcaster.broadcastToRoom(room.code, 'game:result', {
      leaderboard,
      recaps: room.recaps,
    });
    this.broadcastRoomState(room);
  }

  private allActiveGuessersGuessed(room: InternalRoom): boolean {
    const activeGuessers = room.players.filter(
      (p) => p.connected && p.id !== room.drawerId,
    );
    if (activeGuessers.length === 0) return false;
    return activeGuessers.every((p) => p.hasGuessedCorrectly);
  }

  private clearRoomTimer(room: InternalRoom): void {
    if (room.activeTimerHandle) {
      clearTimeout(room.activeTimerHandle);
      room.activeTimerHandle = null;
    }
  }

  private requireSocketContext(socketId: string): {
    room: InternalRoom;
    player: InternalPlayer;
  } {
    const identity = this.socketToPlayer.get(socketId);
    if (!identity) {
      throw new EngineError('UNAUTHORIZED', 'Not joined to any room');
    }
    const room = this.rooms.get(identity.roomCode);
    if (!room) {
      throw new EngineError('ROOM_NOT_FOUND', 'Room no longer exists');
    }
    const player = room.players.find((p) => p.id === identity.playerId);
    if (!player) {
      throw new EngineError('UNAUTHORIZED', 'Player not found in room');
    }
    return { room, player };
  }

  private broadcastRoomState(room: InternalRoom): void {
    for (const player of room.players) {
      if (!player.socketId) continue;
      this.broadcaster.sendToPlayer(player.socketId, 'room:state', this.toPublicState(room, player.id));
    }
  }

  toPublicState(room: InternalRoom, viewerPlayerId: string): RoomPublicState {
    const isDrawer = room.drawerId === viewerPlayerId;
    const now = Date.now();

    return {
      roomId: room.id,
      roomCode: room.code,
      phase: room.phase,
      settings: room.settings,
      players: room.players.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        avatarColor: p.avatarColor,
        score: p.score,
        roundScore: p.roundScore,
        ready: p.ready,
        connected: p.connected,
        isHost: p.isHost,
        hasGuessedCorrectly: p.hasGuessedCorrectly,
      })),
      currentRound: room.currentRound,
      totalRounds: room.totalRounds,
      roundId: room.roundId,
      drawerId: room.drawerId,
      timer: room.timer ? { ...room.timer, serverTime: now } : null,
      strokes: room.strokes.snapshot(),
      guesses: room.guesses,
      hints: room.hints,
      revealedWord: room.phase === 'REVEAL' ? room.revealedWord : null,
      ...(isDrawer && room.phase === 'WORD_SELECTION'
        ? { wordChoicesForDrawer: this.wordService.toPublicChoices(room.wordChoices) }
        : {}),
      ...(isDrawer && room.selectedWord && room.phase === 'GUESSING'
        ? {
            selectedWordForDrawer: {
              mn: room.selectedWord.mn.display,
              en: room.selectedWord.en.display,
            },
          }
        : {}),
      ...(room.phase === 'RESULTS'
        ? {
            results: {
              leaderboard: room.leaderboard,
              recaps: room.recaps,
            },
          }
        : {}),
    };
  }
}
