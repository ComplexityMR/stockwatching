require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

async function runMigrations() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('\\'));

  const client = await pool.connect();
  try {
    for (const stmt of statements) {
      await client.query(stmt);
      console.log('✓ Ran:', stmt.slice(0, 60).replace(/\n/g, ' ') + '...');
    }
    console.log('\n✅ Migrations complete!');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    pool.end();
  }
}

runMigrations();