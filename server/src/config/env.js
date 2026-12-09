import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required in production.');
}

const resolvedLocalTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export const config = {
  nodeEnv,
  port: Number.parseInt(process.env.PORT || '5000', 10),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/sweety_glucose_tracker',
  testDatabaseUrl: process.env.TEST_DATABASE_URL || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (nodeEnv === 'test'
      ? 'test-only-jwt-secret-do-not-use-in-production'
      : 'dev-only-jwt-secret-change-before-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
  appTimezone: process.env.APP_TIMEZONE || resolvedLocalTimezone,
  authCookieName: 'sweety_token',
};
