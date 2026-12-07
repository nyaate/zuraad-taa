import type {
  DrawStroke,
  GuessMessage,
  HintInfo,
  PlayerResultEntry,
  RoomPublicState,
  RoomSettings,
  RoundRecap,
  RoundTimer,
  WordChoicePublic,
} from '../types/index.js';

export interface AckError {
  ok: false;
  code:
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
    | 'INTERNAL_ERROR';
  message: string;
}

export interface RoomSessionAckSuccess {
  ok: true;
  roomCode: string;
  playerId: string;
  sessionToken: string;
  state: RoomPublicState;
}

export type RoomSessionAck = RoomSessionAckSuccess | AckError;

export interface SimpleAckSuccess {
  ok: true;
}

export type SimpleAck = SimpleAckSuccess | AckError;

export interface ClientToServerEvents {
  'room:create': (
    payload: {
      nickname: string;
      avatarColor?: string;
      settings?: Partial<RoomSettings>;
    },
    callback?: (res: RoomSessionAck) => void,
  ) => void;
  'room:join': (
    payload: {
      roomCode: string;
      nickname: string;
      avatarColor?: string;
    },
    callback?: (res: RoomSessionAck) => void,
  ) => void;
  'player:ready': (
    payload: { ready: boolean },
    callback?: (res: SimpleAck) => void,
  ) => void;
  'room:settings': (
    payload: { settings: Partial<RoomSettings> },
    callback?: (res: SimpleAck) => void,
  ) => void;
  'game:start': (
    payload: Record<string, never>,
    callback?: (res: SimpleAck) => void,
  ) => void;
  'word:select': (
    payload: { wordId: string },
    callback?: (res: SimpleAck) => void,
  ) => void;
  'drawing:stroke': (payload: { roundId: string; stroke: DrawStroke }) => void;
  'drawing:undo': (payload: { roundId: string }) => void;
  'drawing:clear': (payload: { roundId: string }) => void;
  'hint:reveal': (
    payload: { roundId: string },
    callback?: (res: SimpleAck) => void,
  ) => void;
  'guess:submit': (
    payload: { roundId: string; text: string },
    callback?: (res: SimpleAck) => void,
  ) => void;
  'game:rematch': (
    payload: Record<string, never>,
    callback?: (res: SimpleAck) => void,
  ) => void;
  'player:reconnect': (
    payload: { roomCode: string; sessionToken: string },
    callback?: (res: RoomSessionAck) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'room:state': (state: RoomPublicState) => void;
  'round:start': (payload: {
    roundId: string;
    roundNumber: number;
    totalRounds: number;
    drawerId: string;
    timer: RoundTimer;
    wordChoices?: WordChoicePublic[];
  }) => void;
  'drawing:update': (payload: {
    roundId: string;
    action: 'stroke' | 'undo' | 'clear';
    stroke?: DrawStroke;
    strokes?: DrawStroke[];
  }) => void;
  'guess:result': (payload: {
    message: GuessMessage;
    playerScore?: number;
    drawerScore?: number;
  }) => void;
  'timer:update': (timer: RoundTimer) => void;
  'hint:update': (hint: HintInfo) => void;
  'round:reveal': (payload: {
    roundId: string;
    word: { mn: string; en: string };
    roundScores: { playerId: string; nickname: string; delta: number; total: number }[];
  }) => void;
  'game:result': (payload: {
    leaderboard: PlayerResultEntry[];
    recaps: RoundRecap[];
  }) => void;
}
