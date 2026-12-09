export default function ReportSummaryCards({ summary }) {
  const count = summary?.count ?? 0;
  const average = summary?.average ?? null;
  const min = summary?.min ?? null;
  const max = summary?.max ?? null;

  return (
    <div className="summary-grid" aria-label="Report summary metrics">
      <div className="stat-card">
        <div className="stat-label">Readings</div>
        <div className="stat-value">{count}</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Average</div>
        <div className="stat-value">
          {average !== null ? (
            <>
              {average}
              <span className="stat-unit">mg/dL</span>
            </>
          ) : (
            '—'
          )}
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Minimum</div>
        <div className="stat-value">
          {min !== null ? (
            <>
              {min}
              <span className="stat-unit">mg/dL</span>
            </>
          ) : (
            '—'
          )}
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Maximum</div>
        <div className="stat-value">
          {max !== null ? (
            <>
              {max}
              <span className="stat-unit">mg/dL</span>
            </>
          ) : (
            '—'
          )}
        </div>
      </div>
    </div>
  );
}
