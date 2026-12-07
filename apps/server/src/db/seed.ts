import 'dotenv/config';
import { createPgPool, runMigrations, seedWords } from './client.js';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL.');
    process.exit(1);
  }
  const pool = createPgPool(url);
  try {
    await runMigrations(pool);
    const count = await seedWords(pool);
    console.log(`Seeded ${count} MN/EN words into PostgreSQL.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
