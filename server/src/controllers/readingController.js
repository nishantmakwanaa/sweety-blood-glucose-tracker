import {
  createReadingForUser,
  deleteReadingForUser,
  getReadingByIdForUser,
  listReadingsForUser,
  updateReadingForUser,
} from '../services/readingService.js';
import {
  validateCreateReadingInput,
  validateListReadingsQuery,
  validateUpdateReadingInput,
  validateUuidParam,
} from '../validators/readingValidator.js';

export async function listReadings(req, res, next) {
  try {
    const filters = validateListReadingsQuery(req.query);
    const data = await listReadingsForUser(req.user.id, filters);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getReading(req, res, next) {
  try {
    const readingId = validateUuidParam(req.params.id);
    const reading = await getReadingByIdForUser(req.user.id, readingId);
    return res.status(200).json({ reading });
  } catch (error) {
    return next(error);
  }
}

export async function createReading(req, res, next) {
  try {
    const input = validateCreateReadingInput(req.body);
    const reading = await createReadingForUser(req.user.id, input);
    return res.status(201).json({ reading });
  } catch (error) {
    return next(error);
  }
}

export async function updateReading(req, res, next) {
  try {
    const readingId = validateUuidParam(req.params.id);
    const updates = validateUpdateReadingInput(req.body);
    const reading = await updateReadingForUser(req.user.id, readingId, updates);
    return res.status(200).json({ reading });
  } catch (error) {
    return next(error);
  }
}

export async function deleteReading(req, res, next) {
  try {
    const readingId = validateUuidParam(req.params.id);
    const deleted = await deleteReadingForUser(req.user.id, readingId);
    return res.status(200).json({
      message: 'Glucose reading deleted successfully.',
      id: deleted.id,
    });
  } catch (error) {
    return next(error);
  }
}
