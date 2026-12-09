import { Droplets, Pencil, Trash2 } from 'lucide-react';
import { READING_SLOTS, SLOT_LABEL_MAP } from '../constants/slots';
import { formatDisplayDate, getLocalTodayString } from '../utils/dateUtils';

export default function ReadingsTable({
  readings,
  loading,
  filters,
  onFilterChange,
  onClearFilters,
  onEdit,
  onRequestDelete,
  editingId,
}) {
  const today = getLocalTodayString();
  const hasFilters = Boolean(filters.date || filters.slot);

  return (
    <section className="card" aria-labelledby="readings-list-heading">
      <div className="table-toolbar">
        <div>
          <h2 id="readings-list-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
            Your readings
          </h2>
          <span className="form-hint">
            {readings.length} {readings.length === 1 ? 'entry' : 'entries'} shown
          </span>
        </div>

        <div className="filter-row">
          <label htmlFor="filter-date" className="form-hint" style={{ fontWeight: 600 }}>
            Date:
          </label>
          <input
            id="filter-date"
            type="date"
            className="input"
            style={{ width: 'auto', padding: '0.35rem 0.55rem' }}
            max={today}
            value={filters.date}
            onChange={(e) => onFilterChange({ ...filters, date: e.target.value })}
          />

          <label htmlFor="filter-slot" className="form-hint" style={{ fontWeight: 600 }}>
            Slot:
          </label>
          <select
            id="filter-slot"
            className="select"
            style={{ width: 'auto', padding: '0.35rem 0.55rem' }}
            value={filters.slot}
            onChange={(e) => onFilterChange({ ...filters, slot: e.target.value })}
          >
            <option value="">All slots</option>
            {READING_SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClearFilters}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading readings...</div>
      ) : readings.length === 0 ? (
        <div className="empty-state">
          <Droplets size={32} aria-hidden="true" style={{ color: 'var(--primary)' }} />
          <p className="empty-state-title">No readings found</p>
          <p style={{ margin: 0 }}>
            {hasFilters
              ? 'Try clearing your date or slot filter.'
              : 'Use the form to log your first blood glucose reading.'}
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
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((reading) => {
                const isEditing = editingId === reading.id;
                return (
                  <tr
                    key={reading.id}
                    style={
                      isEditing ? { backgroundColor: 'var(--primary-soft)' } : undefined
                    }
                  >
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
                    <td style={{ textAlign: 'right' }}>
                      <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(reading)}
                          aria-label={`Edit ${SLOT_LABEL_MAP[reading.slot]} reading on ${reading.reading_date}`}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => onRequestDelete(reading)}
                          aria-label={`Delete ${SLOT_LABEL_MAP[reading.slot]} reading on ${reading.reading_date}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
