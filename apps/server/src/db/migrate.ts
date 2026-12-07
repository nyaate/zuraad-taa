import 'dotenv/config';
import { createPgPool, runMigrations } from './client.js';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL.');
    process.exit(1);
  }
  const pool = createPgPool(url);
  try {
    await runMigrations(pool);
    console.log('PostgreSQL migrations applied successfully.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
