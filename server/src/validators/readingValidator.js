import {
  MAX_GLUCOSE_VALUE,
  MIN_GLUCOSE_VALUE,
  READING_SLOTS,
} from '../constants/slots.js';
import {
  getTodayDateString,
  isFutureDate,
  isValidDateString,
} from '../utils/dateUtils.js';
import { badRequest } from '../utils/errors.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateUuidParam(id) {
  if (typeof id !== 'string' || !UUID_REGEX.test(id)) {
    throw badRequest('Invalid reading ID format.', 'INVALID_ID');
  }
  return id;
}

export function validateGlucoseValue(value) {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw badRequest(
      `Glucose value must be a whole number between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE}.`,
      'INVALID_GLUCOSE_VALUE',
      [{ field: 'glucose_value', message: 'Must be an integer between 40 and 600.' }]
    );
  }

  if (value < MIN_GLUCOSE_VALUE || value > MAX_GLUCOSE_VALUE) {
    throw badRequest(
      `Glucose value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dL.`,
      'GLUCOSE_OUT_OF_RANGE',
      [{ field: 'glucose_value', message: 'Must be between 40 and 600 inclusive.' }]
    );
  }

  return value;
}

export function validateReadingDate(readingDate) {
  if (!isValidDateString(readingDate)) {
    throw badRequest(
      'Reading date must be a valid calendar date in YYYY-MM-DD format.',
      'INVALID_DATE',
      [{ field: 'reading_date', message: 'Use YYYY-MM-DD format.' }]
    );
  }

  const today = getTodayDateString();
  if (isFutureDate(readingDate, today)) {
    throw badRequest(
      `Reading date cannot be in the future (today is ${today}).`,
      'FUTURE_DATE_NOT_ALLOWED',
      [{ field: 'reading_date', message: 'Future dates are not allowed.' }]
    );
  }

  return readingDate;
}

export function validateSlot(slot) {
  if (typeof slot !== 'string' || !READING_SLOTS.includes(slot)) {
    throw badRequest(
      `Slot must be one of: ${READING_SLOTS.join(', ')}.`,
      'INVALID_SLOT',
      [{ field: 'slot', message: `Allowed values: ${READING_SLOTS.join(', ')}.` }]
    );
  }

  return slot;
}

export function validateCreateReadingInput(body) {
  const glucose_value = validateGlucoseValue(body?.glucose_value);
  const reading_date = validateReadingDate(body?.reading_date);
  const slot = validateSlot(body?.slot);

  return {
    glucose_value,
    reading_date,
    slot,
  };
}

export function validateUpdateReadingInput(body) {
  if (!body || typeof body !== 'object') {
    throw badRequest('Request body must be a JSON object.');
  }

  const updates = {};

  if (Object.hasOwn(body, 'glucose_value')) {
    updates.glucose_value = validateGlucoseValue(body.glucose_value);
  }
  if (Object.hasOwn(body, 'reading_date')) {
    updates.reading_date = validateReadingDate(body.reading_date);
  }
  if (Object.hasOwn(body, 'slot')) {
    updates.slot = validateSlot(body.slot);
  }

  if (Object.keys(updates).length === 0) {
    throw badRequest(
      'Provide at least one field to update: glucose_value, reading_date, or slot.'
    );
  }

  return updates;
}

export function validateListReadingsQuery(queryParams) {
  const filters = {};

  if (queryParams.date !== undefined && queryParams.date !== '') {
    if (!isValidDateString(queryParams.date)) {
      throw badRequest('Invalid date filter. Use YYYY-MM-DD.', 'INVALID_DATE');
    }
    filters.date = queryParams.date;
  }

  if (queryParams.startDate !== undefined && queryParams.startDate !== '') {
    if (!isValidDateString(queryParams.startDate)) {
      throw badRequest('Invalid startDate filter. Use YYYY-MM-DD.', 'INVALID_DATE');
    }
    filters.startDate = queryParams.startDate;
  }

  if (queryParams.endDate !== undefined && queryParams.endDate !== '') {
    if (!isValidDateString(queryParams.endDate)) {
      throw badRequest('Invalid endDate filter. Use YYYY-MM-DD.', 'INVALID_DATE');
    }
    filters.endDate = queryParams.endDate;
  }

  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    throw badRequest('startDate cannot be after endDate.', 'INVALID_DATE_RANGE');
  }

  if (queryParams.slot !== undefined && queryParams.slot !== '') {
    filters.slot = validateSlot(queryParams.slot);
  }

  const rawLimit = queryParams.limit ?? '50';
  const rawOffset = queryParams.offset ?? '0';

  const limit = Number.parseInt(String(rawLimit), 10);
  const offset = Number.parseInt(String(rawOffset), 10);

  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw badRequest('limit must be an integer between 1 and 200.');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw badRequest('offset must be a non-negative integer.');
  }

  return {
    ...filters,
    limit,
    offset,
  };
}
