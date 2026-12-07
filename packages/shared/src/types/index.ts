export type Language = 'mn' | 'en';

export type GameMode = 'classic' | 'telephone';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export type WordDifficulty = 'easy' | 'medium' | 'hard';

export type WordCategory =
  | 'animals'
  | 'food'
  | 'objects'
  | 'people'
  | 'places'
  | 'actions'
  | 'funny'
  | 'culture';

export type GamePhase =
  | 'WAITING'
  | 'LOBBY'
  | 'WORD_SELECTION'
  | 'DRAWING'
  | 'GUESSING'
  | 'REVEAL'
  | 'RESULTS'
  | 'CLOSED';

export interface WordLocaleEntry {
  display: string;
  aliases: string[];
}

export interface WordEntry {
  id: string;
  category: WordCategory;
  difficulty: WordDifficulty;
  mn: WordLocaleEntry;
  en: WordLocaleEntry;
}

export interface RoomSettings {
  mode: GameMode;
  maxPlayers: number; // 3 - 10
  rounds: number; // 3 - 10
  drawTimeSeconds: number; // 45 - 90
  difficulty: Difficulty;
  language: Language;
  maxHints: number; // 0 - 2
}

export interface PlayerPublic {
  id: string;
  nickname: string;
  avatarColor: string;
  score: number;
  roundScore: number;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  hasGuessedCorrectly: boolean;
}

export interface DrawPoint {
  x: number; // normalized 0..1 relative to canvas width
  y: number; // normalized 0..1 relative to canvas height
}

export interface DrawStroke {
  id: string;
  color: string;
  width: number; // relative brush width in virtual 800x520 canvas space
  points: DrawPoint[];
  isEraser?: boolean;
}

export interface RoundTimer {
  startedAt: number;
  endsAt: number;
  durationSeconds: number;
  serverTime: number;
}

export interface GuessMessage {
  id: string;
  playerId: string;
  nickname: string;
  text: string;
  correct: boolean;
  pointsAwarded: number;
  isSystem?: boolean;
  createdAt: number;
}

export interface HintInfo {
  revealedCount: number;
  maxHints: number;
  category?: WordCategory;
  maskedWord?: string;
}

export interface WordChoicePublic {
  id: string;
  mn: string;
  en: string;
  category: WordCategory;
  difficulty: WordDifficulty;
}

export interface RoundRecap {
  roundNumber: number;
  drawerId: string;
  drawerNickname: string;
  wordMn: string;
  wordEn: string;
  strokes: DrawStroke[];
  correctGuessersCount: number;
}

export interface PlayerResultEntry {
  playerId: string;
  nickname: string;
  avatarColor: string;
  score: number;
  rank: number;
  correctGuesses: number;
}

export interface RoomPublicState {
  roomId: string;
  roomCode: string;
  phase: GamePhase;
  settings: RoomSettings;
  players: PlayerPublic[];
  currentRound: number;
  totalRounds: number;
  roundId: string | null;
  drawerId: string | null;
  timer: RoundTimer | null;
  strokes: DrawStroke[];
  guesses: GuessMessage[];
  hints: HintInfo;
  revealedWord: { mn: string; en: string } | null;
  wordChoicesForDrawer?: WordChoicePublic[];
  selectedWordForDrawer?: { mn: string; en: string } | null;
  results?: {
    leaderboard: PlayerResultEntry[];
    recaps: RoundRecap[];
  } | null;
}

export const AVATAR_COLORS = [
  '#FF6B6B',
  '#FFD166',
  '#06D6A0',
  '#5B8CFF',
  '#A78BFA',
  '#F97316',
  '#EC4899',
  '#14B8A6',
] as const;

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  mode: 'classic',
  maxPlayers: 5,
  rounds: 5,
  drawTimeSeconds: 60,
  difficulty: 'mixed',
  language: 'mn',
  maxHints: 1,
};
