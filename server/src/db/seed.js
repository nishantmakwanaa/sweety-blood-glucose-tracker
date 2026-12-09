import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { config } from '../config/env.js';
import { runMigrations } from './migrate.js';
import { closePool, getPool } from './pool.js';
import { getTodayDateString } from '../utils/dateUtils.js';

const __filename = fileURLToPath(import.meta.url);

function shiftDate(dateString, deltaDays) {
  const [y, m, d] = dateString.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export const DEMO_USERS = [
  {
    name: 'Aarav Patel',
    email: 'aarav.demo@sweety.local',
    password: 'DemoUser123!',
  },
  {
    name: 'Priya Nair',
    email: 'priya.demo@sweety.local',
    password: 'DemoUser123!',
  },
];

export async function runSeed(pool = getPool()) {
  await runMigrations(pool);

  const today = getTodayDateString();
  const yesterday = shiftDate(today, -1);
  const twoDaysAgo = shiftDate(today, -2);
  const threeDaysAgo = shiftDate(today, -3);
  const lastMonthDate = shiftDate(today, -32);

  const userIds = {};
  for (const demoUser of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(demoUser.password, config.bcryptSaltRounds);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
       RETURNING id, email`,
      [demoUser.name, demoUser.email, passwordHash]
    );
    userIds[demoUser.email] = result.rows[0].id;
  }

  const aaravId = userIds['aarav.demo@sweety.local'];
  const priyaId = userIds['priya.demo@sweety.local'];

  const sampleReadings = [
    // Aarav — Today (3 slots, leaving 1 open for interactive testing)
    { userId: aaravId, date: today, slot: 'fasting', value: 96 },
    { userId: aaravId, date: today, slot: 'after_breakfast', value: 134 },
    { userId: aaravId, date: today, slot: 'after_lunch', value: 128 },
    // Aarav — Yesterday (all 4 slots)
    { userId: aaravId, date: yesterday, slot: 'fasting', value: 92 },
    { userId: aaravId, date: yesterday, slot: 'after_breakfast', value: 141 },
    { userId: aaravId, date: yesterday, slot: 'after_lunch', value: 132 },
    { userId: aaravId, date: yesterday, slot: 'after_dinner', value: 125 },
    // Aarav — Earlier days
    { userId: aaravId, date: twoDaysAgo, slot: 'fasting', value: 98 },
    { userId: aaravId, date: twoDaysAgo, slot: 'after_lunch', value: 139 },
    { userId: aaravId, date: threeDaysAgo, slot: 'fasting', value: 94 },
    { userId: aaravId, date: threeDaysAgo, slot: 'after_dinner', value: 121 },
    // Aarav — Previous month (for Monthly vs MTD comparison)
    { userId: aaravId, date: lastMonthDate, slot: 'fasting', value: 101 },
    { userId: aaravId, date: lastMonthDate, slot: 'after_breakfast', value: 148 },
    { userId: aaravId, date: lastMonthDate, slot: 'after_dinner', value: 136 },

    // Priya — Isolated second user data
    { userId: priyaId, date: today, slot: 'fasting', value: 89 },
    { userId: priyaId, date: today, slot: 'after_breakfast', value: 118 },
    { userId: priyaId, date: yesterday, slot: 'fasting', value: 91 },
    { userId: priyaId, date: yesterday, slot: 'after_dinner', value: 124 },
  ];

  for (const item of sampleReadings) {
    await pool.query(
      `INSERT INTO glucose_readings (user_id, reading_date, slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot)
       DO UPDATE SET glucose_value = EXCLUDED.glucose_value`,
      [item.userId, item.date, item.slot, item.value]
    );
  }

  return {
    usersSeeded: DEMO_USERS.length,
    readingsSeeded: sampleReadings.length,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  runSeed()
    .then(async (summary) => {
      console.log('Seed completed:', summary);
      console.log('Demo credentials (password for both: DemoUser123!):');
      for (const u of DEMO_USERS) {
        console.log(`  - ${u.email}`);
      }
      await closePool();
    })
    .catch(async (error) => {
      console.error('Seed failed:', error);
      await closePool();
      process.exit(1);
    });
}
