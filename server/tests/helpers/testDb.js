import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import EmbeddedPostgres from 'embedded-postgres';
import { runMigrations } from '../../src/db/migrate.js';
import { closePool, createPool, setPool } from '../../src/db/pool.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let embeddedPg = null;
let tempDataDir = null;
let sharedPool = null;

async function stopWindowsEmbeddedPostgres(pgInstance, dataDir) {
  const pgCtlPath = path.resolve(
    __dirname,
    '../../node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe'
  );

  try {
    await execFileAsync(pgCtlPath, ['-D', dataDir, 'stop', '-m', 'immediate', '-W']);
  } catch {
    if (pgInstance?.process) {
      pgInstance.process.kill('SIGTERM');
    }
  }

  if (pgInstance) {
    pgInstance.process = undefined;
  }
}

export async function setupTestDatabase() {
  if (sharedPool) {
    return sharedPool;
  }

  const externalTestUrl = process.env.TEST_DATABASE_URL;
  if (externalTestUrl) {
    sharedPool = createPool(externalTestUrl);
    setPool(sharedPool);
    await runMigrations(sharedPool);
    return sharedPool;
  }

  tempDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sweety-pg-test-'));
  const port = 55432 + Math.floor(Math.random() * 500);

  embeddedPg = new EmbeddedPostgres({
    databaseDir: tempDataDir,
    user: 'postgres',
    password: 'postgres_test_password',
    port,
    persistent: false,
    onLog: () => {},
    onError: () => {},
  });

  await embeddedPg.initialise();
  await embeddedPg.start();
  await embeddedPg.createDatabase('sweety_test');

  const connectionString = `postgresql://postgres:postgres_test_password@127.0.0.1:${port}/sweety_test`;
  sharedPool = createPool(connectionString);
  setPool(sharedPool);
  await runMigrations(sharedPool);
  return sharedPool;
}

export async function resetTestDatabase() {
  if (!sharedPool) {
    throw new Error('Test database is not initialized.');
  }
  await sharedPool.query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
}

export async function teardownTestDatabase() {
  await closePool();
  sharedPool = null;

  if (embeddedPg) {
    const pgToStop = embeddedPg;
    const dirToClean = tempDataDir;
    embeddedPg = null;

    if (process.platform === 'win32' && dirToClean) {
      await stopWindowsEmbeddedPostgres(pgToStop, dirToClean);
    } else {
      await pgToStop.stop();
    }
  }

  if (tempDataDir) {
    await fs.rm(tempDataDir, { recursive: true, force: true }).catch(() => {});
    tempDataDir = null;
  }
}

export function getTestPool() {
  return sharedPool;
}
