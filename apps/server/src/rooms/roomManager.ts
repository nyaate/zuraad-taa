import crypto from 'node:crypto';
import {
  AVATAR_COLORS,
  DEFAULT_ROOM_SETTINGS,
  type GamePhase,
  type GuessMessage,
  type HintInfo,
  type PlayerResultEntry,
  type RoomSettings,
  type RoundRecap,
  type RoundTimer,
  type WordEntry,
} from '@zurta/shared';
import { StrokeHistory } from '../drawing/strokeGuard.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface InternalPlayer {
  id: string;
  nickname: string;
  avatarColor: string;
  score: number;
  roundScore: number;
  correctGuessesTotal: number;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  hasGuessedCorrectly: boolean;
  sessionToken: string;
  socketId: string | null;
  lastGuessAt: number;
}

export interface InternalRoom {
  id: string;
  code: string;
  hostId: string;
  phase: GamePhase;
  settings: RoomSettings;
  players: InternalPlayer[];
  gameId: string | null;
  currentRound: number;
  totalRounds: number;
  drawerOrder: string[];
  drawerCursor: number;
  roundId: string | null;
  drawerId: string | null;
  wordChoices: WordEntry[];
  selectedWord: WordEntry | null;
  usedWordIds: Set<string>;
  timer: RoundTimer | null;
  strokes: StrokeHistory;
  guesses: GuessMessage[];
  hints: HintInfo;
  revealedWord: { mn: string; en: string } | null;
  recaps: RoundRecap[];
  leaderboard: PlayerResultEntry[];
  activeTimerHandle: NodeJS.Timeout | null;
  lastActivityAt: number;
}

export function generateRoomCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, ROOM_CODE_ALPHABET.length);
      code += ROOM_CODE_ALPHABET[idx];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function createInternalRoom(params: {
  nickname: string;
  avatarColor?: string;
  settings?: Partial<RoomSettings>;
  socketId: string | null;
  existingCodes: Set<string>;
}): { room: InternalRoom; host: InternalPlayer } {
  const roomId = crypto.randomUUID();
  const code = generateRoomCode(params.existingCodes);
  const hostId = crypto.randomUUID();
  const sessionToken = crypto.randomBytes(24).toString('hex');

  const settings: RoomSettings = {
    ...DEFAULT_ROOM_SETTINGS,
    ...params.settings,
  };

  const host: InternalPlayer = {
    id: hostId,
    nickname: params.nickname,
    avatarColor: params.avatarColor ?? AVATAR_COLORS[0],
    score: 0,
    roundScore: 0,
    correctGuessesTotal: 0,
    ready: true,
    connected: true,
    isHost: true,
    hasGuessedCorrectly: false,
    sessionToken,
    socketId: params.socketId,
    lastGuessAt: 0,
  };

  const room: InternalRoom = {
    id: roomId,
    code,
    hostId,
    phase: 'LOBBY',
    settings,
    players: [host],
    gameId: null,
    currentRound: 0,
    totalRounds: settings.rounds,
    drawerOrder: [],
    drawerCursor: 0,
    roundId: null,
    drawerId: null,
    wordChoices: [],
    selectedWord: null,
    usedWordIds: new Set<string>(),
    timer: null,
    strokes: new StrokeHistory(),
    guesses: [],
    hints: { revealedCount: 0, maxHints: settings.maxHints },
    revealedWord: null,
    recaps: [],
    leaderboard: [],
    activeTimerHandle: null,
    lastActivityAt: Date.now(),
  };

  return { room, host };
}
