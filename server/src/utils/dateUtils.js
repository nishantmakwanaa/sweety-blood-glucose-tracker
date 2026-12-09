import { config } from '../config/env.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

/**
 * Returns today's calendar date as YYYY-MM-DD in the configured APP_TIMEZONE.
 */
export function getTodayDateString(timeZone = config.appTimezone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * Returns the current calendar month as YYYY-MM in the configured APP_TIMEZONE.
 */
export function getCurrentMonthString(timeZone = config.appTimezone) {
  return getTodayDateString(timeZone).slice(0, 7);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Validates that a string is a real YYYY-MM calendar month.
 */
export function isValidMonthString(value) {
  if (typeof value !== 'string' || !MONTH_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  return year >= 1900 && year <= 2999 && month >= 1 && month <= 12;
}

/**
 * Checks whether a YYYY-MM-DD string is strictly in the future relative to APP_TIMEZONE today.
 */
export function isFutureDate(dateString, todayString = getTodayDateString()) {
  return dateString > todayString;
}

/**
 * Returns the first and last YYYY-MM-DD dates of a YYYY-MM calendar month.
 */
export function getMonthDateRange(monthString) {
  const [yearStr, monthStr] = monthString.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startDate = `${monthString}-01`;
  const endDate = `${monthString}-${String(lastDay).padStart(2, '0')}`;
  return { startDate, endDate };
}

/**
 * Returns the first day of the month for a given YYYY-MM-DD date string.
 */
export function getMonthStartForDate(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}
