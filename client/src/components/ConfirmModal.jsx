import { useEffect } from 'react';
import { SLOT_LABEL_MAP } from '../constants/slots';
import { formatDisplayDate } from '../utils/dateUtils';

export default function ConfirmModal({ reading, onCancel, onConfirm, isDeleting }) {
  useEffect(() => {
    if (!reading) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reading, onCancel, isDeleting]);

  if (!reading) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="modal-card">
        <h2 id="delete-modal-title" className="modal-title">
          Delete glucose reading?
        </h2>
        <p style={{ margin: '0 0 1.25rem', color: 'var(--text-muted)' }}>
          This will permanently remove your{' '}
          <strong>{SLOT_LABEL_MAP[reading.slot] || reading.slot}</strong> reading of{' '}
          <strong>{reading.glucose_value} mg/dL</strong> on{' '}
          <strong>{formatDisplayDate(reading.reading_date)}</strong>.
        </p>
        <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete reading'}
          </button>
        </div>
      </div>
    </div>
  );
}
