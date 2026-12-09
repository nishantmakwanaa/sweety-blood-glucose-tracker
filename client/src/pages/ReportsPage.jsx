import { AlertCircle, CalendarRange } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ReportSummaryCards from '../components/ReportSummaryCards';
import { SLOT_LABEL_MAP } from '../constants/slots';
import { reportsApi } from '../services/api';
import {
  formatDisplayDate,
  formatDisplayMonth,
  getLocalCurrentMonthString,
  getLocalTodayString,
} from '../utils/dateUtils';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-Date' },
  { id: 'monthly', label: 'Monthly' },
];

export default function ReportsPage() {
  const today = getLocalTodayString();
  const currentMonth = getLocalCurrentMonthString();

  const [reportType, setReportType] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      let data;
      if (reportType === 'daily') {
        data = await reportsApi.daily(selectedDate);
      } else if (reportType === 'month-to-date') {
        data = await reportsApi.monthToDate(selectedDate);
      } else {
        data = await reportsApi.monthly(selectedMonth);
      }
      setReport(data);
    } catch (err) {
      setError(err.message || 'Unable to load report.');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [reportType, selectedDate, selectedMonth]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  function getPeriodLabel() {
    if (!report) return '';
    if (report.type === 'daily') {
      return `Date: ${formatDisplayDate(report.date)}`;
    }
    if (report.type === 'month-to-date') {
      return `${formatDisplayDate(report.startDate)} – ${formatDisplayDate(report.endDate)}`;
    }
    return `${formatDisplayMonth(report.month)} (${formatDisplayDate(report.startDate)} – ${formatDisplayDate(report.endDate)})`;
  }

  const maxBreakdownAvg = report?.dailyBreakdown?.length
    ? Math.max(...report.dailyBreakdown.map((d) => d.average || 0), 200)
    : 200;

  return (
    <main className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Glucose Reports</h1>
          <p className="page-subtitle">
            Review daily, month-to-date, and full calendar month summaries.
          </p>
        </div>

        <div className="tabs" role="tablist" aria-label="Report period">
          {REPORT_TYPES.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={reportType === tab.id}
              className={`tab-btn${reportType === tab.id ? ' active' : ''}`}
              onClick={() => setReportType(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="table-toolbar" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <CalendarRange size={18} aria-hidden="true" style={{ color: 'var(--primary)' }} />
            <span style={{ fontWeight: 600 }}>
              {loading ? 'Loading period...' : getPeriodLabel()}
            </span>
          </div>

          <div className="filter-row">
            {reportType === 'monthly' ? (
              <>
                <label htmlFor="report-month" className="form-label">
                  Select month:
                </label>
                <input
                  id="report-month"
                  type="month"
                  className="input"
                  style={{ width: 'auto' }}
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                />
              </>
            ) : (
              <>
                <label htmlFor="report-date" className="form-label">
                  {reportType === 'daily' ? 'Select date:' : 'Through date:'}
                </label>
                <input
                  id="report-date"
                  type="date"
                  className="input"
                  style={{ width: 'auto' }}
                  max={today}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card empty-state">Loading report...</div>
      ) : report ? (
        <>
          <ReportSummaryCards summary={report.summary} />

          {report.type === 'monthly' && report.dailyBreakdown?.length > 0 && (
            <section
              className="card"
              style={{ marginBottom: '1.5rem' }}
              aria-labelledby="daily-breakdown-heading"
            >
              <h2
                id="daily-breakdown-heading"
                style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}
              >
                Daily averages in {formatDisplayMonth(report.month)}
              </h2>
              <div className="form-stack" style={{ gap: '0.75rem' }}>
                {report.dailyBreakdown.map((day) => {
                  const widthPct = Math.max(
                    8,
                    Math.min(100, Math.round((day.average / maxBreakdownAvg) * 100))
                  );
                  return (
                    <div
                      key={day.reading_date}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '130px 1fr 170px',
                        alignItems: 'center',
                        gap: '0.75rem',
                      }}
                    >
                      <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                        {formatDisplayDate(day.reading_date)}
                      </span>
                      <div className="bar-track" aria-hidden="true">
                        <div className="bar-fill" style={{ width: `${widthPct}%` }} />
                      </div>
                      <span
                        style={{
                          fontSize: '0.85rem',
                          textAlign: 'right',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <strong>{day.average}</strong> mg/dL ({day.count}{' '}
                        {day.count === 1 ? 'entry' : 'entries'})
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="card" aria-labelledby="report-readings-heading">
            <h2
              id="report-readings-heading"
              style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}
            >
              Readings in selected period
            </h2>

            {report.readings.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state-title">No readings recorded in this period</p>
                <p style={{ margin: 0 }}>
                  Select another date or log new readings from the Dashboard.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Slot</th>
                      <th>Glucose</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.readings.map((reading) => (
                      <tr key={reading.id}>
                        <td>{formatDisplayDate(reading.reading_date)}</td>
                        <td>
                          <span className={`badge badge-${reading.slot}`}>
                            {SLOT_LABEL_MAP[reading.slot] || reading.slot}
                          </span>
                        </td>
                        <td>
                          <span className="glucose-reading-value">
                            {reading.glucose_value}
                          </span>{' '}
                          <span className="form-hint">mg/dL</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}

      <DisclaimerBanner />
    </main>
  );
}
