import type { Pool } from 'pg';
import {
  DEFAULT_WORD_BANK,
  type DrawStroke,
  type GameMode,
  type PlayerResultEntry,
  type RoomSettings,
  type WordCategory,
  type WordDifficulty,
  type WordEntry,
  type WordLocaleEntry,
} from '@zurta/shared';
import { createPgPool, runMigrations, seedWords } from './client.js';

export interface GameRepository {
  readonly mode: 'postgres' | 'memory';
  loadWords(): Promise<WordEntry[]>;
  saveRoom(params: {
    id: string;
    code: string;
    hostId: string;
    status: string;
    settings: RoomSettings;
  }): Promise<void>;
  updateRoom(params: {
    id: string;
    status: string;
    hostId: string | null;
    settings: RoomSettings;
  }): Promise<void>;
  upsertPlayer(params: {
    id: string;
    roomId: string;
    nickname: string;
    avatarColor: string;
    score: number;
    connected: boolean;
    sessionToken: string;
  }): Promise<void>;
  createGame(params: {
    id: string;
    roomId: string;
    mode: GameMode;
    round: number;
  }): Promise<void>;
  updateGame(params: {
    id: string;
    status: string;
    round: number;
    ended?: boolean;
  }): Promise<void>;
  createRound(params: {
    id: string;
    gameId: string;
    roundNumber: number;
    wordId: string | null;
    drawerId: string | null;
  }): Promise<void>;
  updateRoundWord(params: { id: string; wordId: string }): Promise<void>;
  finishRound(params: {
    id: string;
    drawerId: string | null;
    strokes: DrawStroke[];
  }): Promise<void>;
  recordGuess(params: {
    roundId: string;
    playerId: string;
    answer: string;
    correct: boolean;
    pointsAwarded: number;
  }): Promise<void>;
  saveResults(params: {
    gameId: string;
    leaderboard: PlayerResultEntry[];
  }): Promise<void>;
  close(): Promise<void>;
}

export class InMemoryRepository implements GameRepository {
  readonly mode = 'memory' as const;

  async loadWords(): Promise<WordEntry[]> {
    return DEFAULT_WORD_BANK;
  }

  async saveRoom(): Promise<void> {}
  async updateRoom(): Promise<void> {}
  async upsertPlayer(): Promise<void> {}
  async createGame(): Promise<void> {}
  async updateGame(): Promise<void> {}
  async createRound(): Promise<void> {}
  async updateRoundWord(): Promise<void> {}
  async finishRound(): Promise<void> {}
  async recordGuess(): Promise<void> {}
  async saveResults(): Promise<void> {}
  async close(): Promise<void> {}
}

export class PostgresRepository implements GameRepository {
  readonly mode = 'postgres' as const;

  constructor(private readonly pool: Pool) {}

  async loadWords(): Promise<WordEntry[]> {
    const res = await this.pool.query<{
      id: string;
      category: WordCategory;
      difficulty: WordDifficulty;
      mn: WordLocaleEntry;
      en: WordLocaleEntry;
    }>('SELECT id, category, difficulty, mn, en FROM words ORDER BY id ASC');
    if (res.rows.length === 0) {
      await seedWords(this.pool);
      return DEFAULT_WORD_BANK;
    }
    return res.rows;
  }

  async saveRoom(params: {
    id: string;
    code: string;
    hostId: string;
    status: string;
    settings: RoomSettings;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO rooms (id, code, host_id, status, settings)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         host_id = EXCLUDED.host_id,
         status = EXCLUDED.status,
         settings = EXCLUDED.settings,
         updated_at = NOW()`,
      [params.id, params.code, params.hostId, params.status, JSON.stringify(params.settings)],
    );
  }

  async updateRoom(params: {
    id: string;
    status: string;
    hostId: string | null;
    settings: RoomSettings;
  }): Promise<void> {
    await this.pool.query(
      `UPDATE rooms
       SET status = $2, host_id = $3, settings = $4::jsonb, updated_at = NOW()
       WHERE id = $1`,
      [params.id, params.status, params.hostId, JSON.stringify(params.settings)],
    );
  }

  async upsertPlayer(params: {
    id: string;
    roomId: string;
    nickname: string;
    avatarColor: string;
    score: number;
    connected: boolean;
    sessionToken: string;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO players (id, room_id, nickname, avatar_color, score, connected, session_token)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         nickname = EXCLUDED.nickname,
         avatar_color = EXCLUDED.avatar_color,
         score = EXCLUDED.score,
         connected = EXCLUDED.connected`,
      [
        params.id,
        params.roomId,
        params.nickname,
        params.avatarColor,
        params.score,
        params.connected,
        params.sessionToken,
      ],
    );
  }

  async createGame(params: {
    id: string;
    roomId: string;
    mode: GameMode;
    round: number;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO games (id, room_id, mode, status, round)
       VALUES ($1, $2, $3, 'ACTIVE', $4)`,
      [params.id, params.roomId, params.mode, params.round],
    );
  }

  async updateGame(params: {
    id: string;
    status: string;
    round: number;
    ended?: boolean;
  }): Promise<void> {
    await this.pool.query(
      `UPDATE games
       SET status = $2, round = $3, ended_at = CASE WHEN $4 THEN NOW() ELSE ended_at END
       WHERE id = $1`,
      [params.id, params.status, params.round, Boolean(params.ended)],
    );
  }

  async createRound(params: {
    id: string;
    gameId: string;
    roundNumber: number;
    wordId: string | null;
    drawerId: string | null;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO rounds (id, game_id, round_number, word_id, drawer_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [params.id, params.gameId, params.roundNumber, params.wordId, params.drawerId],
    );
  }

  async updateRoundWord(params: { id: string; wordId: string }): Promise<void> {
    await this.pool.query(`UPDATE rounds SET word_id = $2 WHERE id = $1`, [
      params.id,
      params.wordId,
    ]);
  }

  async finishRound(params: {
    id: string;
    drawerId: string | null;
    strokes: DrawStroke[];
  }): Promise<void> {
    await this.pool.query(`UPDATE rounds SET ended_at = NOW() WHERE id = $1`, [params.id]);
    if (params.drawerId) {
      await this.pool.query(
        `INSERT INTO drawings (round_id, player_id, data)
         VALUES ($1, $2, $3::jsonb)`,
        [params.id, params.drawerId, JSON.stringify(params.strokes)],
      );
    }
  }

  async recordGuess(params: {
    roundId: string;
    playerId: string;
    answer: string;
    correct: boolean;
    pointsAwarded: number;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO guesses (round_id, player_id, answer, correct, points_awarded)
       VALUES ($1, $2, $3, $4, $5)`,
      [params.roundId, params.playerId, params.answer, params.correct, params.pointsAwarded],
    );
  }

  async saveResults(params: {
    gameId: string;
    leaderboard: PlayerResultEntry[];
  }): Promise<void> {
    for (const entry of params.leaderboard) {
      await this.pool.query(
        `INSERT INTO results (game_id, player_id, final_score, rank)
         VALUES ($1, $2, $3, $4)`,
        [params.gameId, entry.playerId, entry.score, entry.rank],
      );
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export async function createRepository(): Promise<GameRepository> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn('[db] DATABASE_URL not set; running with in-memory persistence + bundled word bank.');
    return new InMemoryRepository();
  }

  const pool = createPgPool(url);
  try {
    await pool.query('SELECT 1');
    if (process.env.AUTO_MIGRATE !== 'false') {
      await runMigrations(pool);
      await seedWords(pool);
    }
    console.log('[db] Connected to PostgreSQL.');
    return new PostgresRepository(pool);
  } catch (err) {
    console.warn(
      '[db] PostgreSQL unreachable; falling back to in-memory persistence:',
      err instanceof Error ? err.message : err,
    );
    await pool.end().catch(() => {});
    return new InMemoryRepository();
  }
}
