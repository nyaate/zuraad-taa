import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { DEFAULT_WORD_BANK } from '@zurta/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createPgPool(connectionString: string): Pool {
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export async function runMigrations(pool: Pool): Promise<void> {
  const migrationPath = path.resolve(
    __dirname,
    '../../../../config/database/migrations/001_initial_schema.sql',
  );
  const sql = await fs.readFile(migrationPath, 'utf8');
  await pool.query(sql);
}

export async function seedWords(pool: Pool): Promise<number> {
  let inserted = 0;
  for (const word of DEFAULT_WORD_BANK) {
    const res = await pool.query(
      `INSERT INTO words (id, category, difficulty, mn, en)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         category = EXCLUDED.category,
         difficulty = EXCLUDED.difficulty,
         mn = EXCLUDED.mn,
         en = EXCLUDED.en`,
      [
        word.id,
        word.category,
        word.difficulty,
        JSON.stringify(word.mn),
        JSON.stringify(word.en),
      ],
    );
    if (res.rowCount) inserted += res.rowCount;
  }
  return inserted;
}
