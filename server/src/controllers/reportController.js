import {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
} from '../services/reportService.js';
import {
  validateDailyReportQuery,
  validateMonthToDateReportQuery,
  validateMonthlyReportQuery,
} from '../validators/reportValidator.js';

export async function dailyReport(req, res, next) {
  try {
    const { date } = validateDailyReportQuery(req.query);
    const report = await getDailyReport(req.user.id, date);
    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}

export async function monthToDateReport(req, res, next) {
  try {
    const { date } = validateMonthToDateReportQuery(req.query);
    const report = await getMonthToDateReport(req.user.id, date);
    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}

export async function monthlyReport(req, res, next) {
  try {
    const { month } = validateMonthlyReportQuery(req.query);
    const report = await getMonthlyReport(req.user.id, month);
    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}
