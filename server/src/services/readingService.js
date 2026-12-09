import { MAX_READINGS_PER_DAY, SLOT_ORDER_SQL } from '../constants/slots.js';
import { query, withTransaction } from '../db/pool.js';
import { conflict, notFound } from '../utils/errors.js';

const READING_SELECT_COLUMNS = `
  id,
  user_id,
  glucose_value,
  reading_date::text AS reading_date,
  slot,
  created_at,
  updated_at
`;

export async function listReadingsForUser(userId, filters) {
  const conditions = ['user_id = $1'];
  const params = [userId];

  if (filters.date) {
    params.push(filters.date);
    conditions.push(`reading_date = $${params.length}`);
  }
  if (filters.startDate) {
    params.push(filters.startDate);
    conditions.push(`reading_date >= $${params.length}`);
  }
  if (filters.endDate) {
    params.push(filters.endDate);
    conditions.push(`reading_date <= $${params.length}`);
  }
  if (filters.slot) {
    params.push(filters.slot);
    conditions.push(`slot = $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM glucose_readings WHERE ${whereClause}`,
    params
  );

  const listParams = [...params, filters.limit, filters.offset];
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const rowsResult = await query(
    `SELECT ${READING_SELECT_COLUMNS}
     FROM glucose_readings
     WHERE ${whereClause}
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}, created_at DESC
     LIMIT ${limitParam} OFFSET ${offsetParam}`,
    listParams
  );

  return {
    readings: rowsResult.rows,
    pagination: {
      total: countResult.rows[0].total,
      limit: filters.limit,
      offset: filters.offset,
    },
  };
}

export async function getReadingByIdForUser(userId, readingId) {
  const result = await query(
    `SELECT ${READING_SELECT_COLUMNS}
     FROM glucose_readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );

  if (result.rowCount === 0) {
    throw notFound('Glucose reading not found.');
  }

  return result.rows[0];
}

/**
 * Concurrency-safe creation of a glucose reading:
 * Inside a PostgreSQL transaction, we lock the user's row (SELECT ... FOR UPDATE)
 * so concurrent requests from the same user serialize before checking the
 * slot uniqueness and 4-readings-per-day cap. Database UNIQUE and trigger
 * constraints act as defense-in-depth.
 */
export async function createReadingForUser(userId, { glucose_value, reading_date, slot }) {
  return withTransaction(async (client) => {
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const duplicateCheck = await client.query(
      `SELECT id FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND slot = $3`,
      [userId, reading_date, slot]
    );
    if (duplicateCheck.rowCount > 0) {
      throw conflict(
        `You already logged a "${slot}" reading on ${reading_date}.`,
        'SLOT_ALREADY_USED'
      );
    }

    const dailyCountResult = await client.query(
      `SELECT COUNT(*)::int AS count FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reading_date]
    );
    if (dailyCountResult.rows[0].count >= MAX_READINGS_PER_DAY) {
      throw conflict(
        `Maximum of ${MAX_READINGS_PER_DAY} readings per day reached for ${reading_date}.`,
        'DAILY_LIMIT_REACHED'
      );
    }

    const insertResult = await client.query(
      `INSERT INTO glucose_readings (user_id, glucose_value, reading_date, slot)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_SELECT_COLUMNS}`,
      [userId, glucose_value, reading_date, slot]
    );

    return insertResult.rows[0];
  });
}

/**
 * Concurrency-safe update of a glucose reading:
 * Locks the user's row, verifies ownership, excludes the current reading ID
 * from duplicate-slot and daily-count checks, and applies updates atomically.
 */
export async function updateReadingForUser(userId, readingId, updates) {
  return withTransaction(async (client) => {
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const existingResult = await client.query(
      `SELECT ${READING_SELECT_COLUMNS}
       FROM glucose_readings
       WHERE id = $1 AND user_id = $2`,
      [readingId, userId]
    );

    if (existingResult.rowCount === 0) {
      throw notFound('Glucose reading not found.');
    }

    const existing = existingResult.rows[0];
    const nextGlucoseValue = updates.glucose_value ?? existing.glucose_value;
    const nextReadingDate = updates.reading_date ?? existing.reading_date;
    const nextSlot = updates.slot ?? existing.slot;

    const duplicateCheck = await client.query(
      `SELECT id FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4`,
      [userId, nextReadingDate, nextSlot, readingId]
    );
    if (duplicateCheck.rowCount > 0) {
      throw conflict(
        `You already logged a "${nextSlot}" reading on ${nextReadingDate}.`,
        'SLOT_ALREADY_USED'
      );
    }

    const dailyCountResult = await client.query(
      `SELECT COUNT(*)::int AS count FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
      [userId, nextReadingDate, readingId]
    );
    if (dailyCountResult.rows[0].count >= MAX_READINGS_PER_DAY) {
      throw conflict(
        `Maximum of ${MAX_READINGS_PER_DAY} readings per day reached for ${nextReadingDate}.`,
        'DAILY_LIMIT_REACHED'
      );
    }

    const updateResult = await client.query(
      `UPDATE glucose_readings
       SET glucose_value = $1, reading_date = $2, slot = $3
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_SELECT_COLUMNS}`,
      [nextGlucoseValue, nextReadingDate, nextSlot, readingId, userId]
    );

    return updateResult.rows[0];
  });
}

export async function deleteReadingForUser(userId, readingId) {
  const result = await query(
    `DELETE FROM glucose_readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [readingId, userId]
  );

  if (result.rowCount === 0) {
    throw notFound('Glucose reading not found.');
  }

  return { id: result.rows[0].id };
}
