import pg from 'pg';
import { config } from '../config/env.js';

const { Pool, types } = pg;

// Return PostgreSQL DATE (OID 1082) as raw 'YYYY-MM-DD' strings to prevent timezone shift bugs.
types.setTypeParser(1082, (value) => value);

let activePool = null;

export function createPool(connectionString = config.databaseUrl) {
  return new Pool({
    connectionString,
  });
}

export function getPool() {
  if (!activePool) {
    activePool = createPool();
  }
  return activePool;
}

export function setPool(pool) {
  activePool = pool;
}

export async function closePool() {
  if (activePool) {
    const poolToClose = activePool;
    activePool = null;
    await poolToClose.end();
  }
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
