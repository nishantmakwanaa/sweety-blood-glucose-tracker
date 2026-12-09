import { createApp } from './app.js';
import { config } from './config/env.js';
import { closePool, query } from './db/pool.js';

const app = createApp();

async function startServer() {
  try {
    await query('SELECT 1');
  } catch (error) {
    console.error('Failed to connect to PostgreSQL on startup:', error.message);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    console.log(
      `Sweety API listening on http://localhost:${config.port} (timezone: ${config.appTimezone})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
