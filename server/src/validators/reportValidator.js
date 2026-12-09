import {
  getCurrentMonthString,
  getTodayDateString,
  isFutureDate,
  isValidDateString,
  isValidMonthString,
} from '../utils/dateUtils.js';
import { badRequest } from '../utils/errors.js';

export function validateDailyReportQuery(queryParams) {
  const date = queryParams.date || getTodayDateString();
  if (!isValidDateString(date)) {
    throw badRequest('Invalid date parameter. Use YYYY-MM-DD format.', 'INVALID_DATE');
  }
  return { date };
}

export function validateMonthToDateReportQuery(queryParams) {
  const today = getTodayDateString();
  const date = queryParams.date || today;
  if (!isValidDateString(date)) {
    throw badRequest('Invalid date parameter. Use YYYY-MM-DD format.', 'INVALID_DATE');
  }
  if (isFutureDate(date, today)) {
    throw badRequest(
      `Month-to-date end date cannot be in the future (today is ${today}).`,
      'FUTURE_DATE_NOT_ALLOWED'
    );
  }
  return { date };
}

export function validateMonthlyReportQuery(queryParams) {
  const month = queryParams.month || getCurrentMonthString();
  if (!isValidMonthString(month)) {
    throw badRequest('Invalid month parameter. Use YYYY-MM format.', 'INVALID_MONTH');
  }
  return { month };
}
