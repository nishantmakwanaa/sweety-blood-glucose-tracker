import { SLOT_ORDER_SQL } from '../constants/slots.js';
import { query } from '../db/pool.js';
import { getMonthDateRange, getMonthStartForDate } from '../utils/dateUtils.js';

async function getRangeSummaryAndReadings(userId, startDate, endDate) {
  const summaryResult = await query(
    `SELECT
       COUNT(*)::int AS count,
       CASE WHEN COUNT(*) = 0 THEN NULL
            ELSE ROUND(AVG(glucose_value)::numeric, 1)::float8
       END AS average,
       MIN(glucose_value)::int AS min,
       MAX(glucose_value)::int AS max
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const readingsResult = await query(
    `SELECT
       id,
       user_id,
       glucose_value,
       reading_date::text AS reading_date,
       slot,
       created_at,
       updated_at
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date ASC, ${SLOT_ORDER_SQL}, created_at ASC`,
    [userId, startDate, endDate]
  );

  return {
    summary: summaryResult.rows[0],
    readings: readingsResult.rows,
  };
}

export async function getDailyReport(userId, date) {
  const { summary, readings } = await getRangeSummaryAndReadings(userId, date, date);
  return {
    type: 'daily',
    date,
    startDate: date,
    endDate: date,
    summary,
    readings,
  };
}

export async function getMonthToDateReport(userId, date) {
  const startDate = getMonthStartForDate(date);
  const { summary, readings } = await getRangeSummaryAndReadings(userId, startDate, date);
  return {
    type: 'month-to-date',
    date,
    startDate,
    endDate: date,
    summary,
    readings,
  };
}

export async function getMonthlyReport(userId, month) {
  const { startDate, endDate } = getMonthDateRange(month);
  const { summary, readings } = await getRangeSummaryAndReadings(userId, startDate, endDate);

  const dailyBreakdownResult = await query(
    `SELECT
       reading_date::text AS reading_date,
       COUNT(*)::int AS count,
       ROUND(AVG(glucose_value)::numeric, 1)::float8 AS average,
       MIN(glucose_value)::int AS min,
       MAX(glucose_value)::int AS max
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );

  return {
    type: 'monthly',
    month,
    startDate,
    endDate,
    summary,
    dailyBreakdown: dailyBreakdownResult.rows,
    readings,
  };
}
