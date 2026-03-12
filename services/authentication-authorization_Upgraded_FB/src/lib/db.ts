import pkg from 'pg';
const { Pool } = pkg;

/**
 * PostgreSQL connection pool
 * Extracted from case management backend
 */

const isProduction = process.env.NODE_ENV === 'production';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isProduction
    ? { rejectUnauthorized: false }
    : false,
  max: 10,
  min: 2,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('connect', () => {
  console.log('[Database] Client connected');
});

pool.on('error', (err) => {
  console.error('[Database] Unexpected error:', err);
});

export default pool;
