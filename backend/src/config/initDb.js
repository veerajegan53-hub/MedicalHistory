/**
 * Runs database/schema.sql against the configured PostgreSQL database.
 * Usage: npm run init-db
 * Safe to re-run: all statements use CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const pool = require('./db');

async function initDb() {
  const schemaPath = path.join(__dirname, '..', '..', '..', 'database', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  const client = await pool.connect();
  try {
    console.log('Connecting to PostgreSQL and applying schema...');
    await client.query(sql);
    console.log('Schema applied successfully. Database is ready (empty, no demo data).');
  } catch (err) {
    console.error('Failed to initialize database:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

initDb();
