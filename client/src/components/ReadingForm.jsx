import { AlertCircle, CheckCircle2, PlusCircle, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  MAX_GLUCOSE_VALUE,
  MAX_READINGS_PER_DAY,
  MIN_GLUCOSE_VALUE,
  READING_SLOTS,
} from '../constants/slots';
import { readingsApi } from '../services/api';
import { getLocalTodayString } from '../utils/dateUtils';

export default function ReadingForm({
  editingReading,
  onCancelEdit,
  onSaved,
  refreshTrigger,
}) {
  const today = getLocalTodayString();
  const [readingDate, setReadingDate] = useState(today);
  const [slot, setSlot] = useState('fasting');
  const [glucoseValue, setGlucoseValue] = useState('');
  const [dateReadings, setDateReadings] = useState([]);
  const [loadingDateInfo, setLoadingDateInfo] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync form fields when switching into or out of edit mode
  useEffect(() => {
    setFieldErrors({});
    setServerError('');
    if (editingReading) {
      setReadingDate(editingReading.reading_date);
      setSlot(editingReading.slot);
      setGlucoseValue(String(editingReading.glucose_value));
      setSuccessMessage('');
    } else {
      setReadingDate(today);
      setGlucoseValue('');
    }
  }, [editingReading, today]);

  // Fetch readings for the currently selected date so slot availability is always accurate
  useEffect(() => {
    let cancelled = false;
    async function loadDayReadings() {
      if (!readingDate) {
        setDateReadings([]);
        return;
      }
      setLoadingDateInfo(true);
      try {
        const data = await readingsApi.list({ date: readingDate, limit: 10 });
        if (!cancelled) {
          setDateReadings(data.readings || []);
        }
      } catch {
        if (!cancelled) {
          setDateReadings([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingDateInfo(false);
        }
      }
    }
    loadDayReadings();
    return () => {
      cancelled = true;
    };
  }, [readingDate, refreshTrigger]);

  // Compute occupied slots excluding the reading currently being edited
  const occupiedSlots = new Set(
    dateReadings
      .filter((r) => !editingReading || r.id !== editingReading.id)
      .map((r) => r.slot)
  );
  const dailyCountExcludingCurrent = dateReadings.filter(
    (r) => !editingReading || r.id !== editingReading.id
  ).length;
  const isDailyLimitReached = dailyCountExcludingCurrent >= MAX_READINGS_PER_DAY;

  // Auto-select first open slot when adding a reading and current slot is occupied
  useEffect(() => {
    if (!editingReading && occupiedSlots.has(slot)) {
      const firstAvailable = READING_SLOTS.find((s) => !occupiedSlots.has(s.value));
      if (firstAvailable) {
        setSlot(firstAvailable.value);
      }
    }
  }, [dateReadings, editingReading]); // eslint-disable-line react-hooks/exhaustive-deps

  function validateClient() {
    const errors = {};
    if (!readingDate) {
      errors.reading_date = 'Please select a reading date.';
    } else if (readingDate > today) {
      errors.reading_date = 'Future dates are not allowed.';
    }

    if (!slot) {
      errors.slot = 'Please select a reading slot.';
    } else if (occupiedSlots.has(slot)) {
      errors.slot = 'A reading for this slot already exists on the selected date.';
    }

    const trimmed = String(glucoseValue).trim();
    if (!trimmed) {
      errors.glucose_value = 'Please enter a glucose value.';
    } else if (!/^\d+$/.test(trimmed)) {
      errors.glucose_value = 'Glucose value must be a whole number (no decimals).';
    } else {
      const parsed = Number.parseInt(trimmed, 10);
      if (parsed < MIN_GLUCOSE_VALUE || parsed > MAX_GLUCOSE_VALUE) {
        errors.glucose_value = `Glucose value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dL.`;
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    setSuccessMessage('');

    if (!validateClient()) {
      return;
    }

    const payload = {
      reading_date: readingDate,
      slot,
      glucose_value: Number.parseInt(String(glucoseValue).trim(), 10),
    };

    setSubmitting(true);
    try {
      if (editingReading) {
        await readingsApi.update(editingReading.id, payload);
        setSuccessMessage('Reading updated.');
      } else {
        await readingsApi.create(payload);
        setGlucoseValue('');
        setSuccessMessage('Reading saved.');
      }
      onSaved();
    } catch (error) {
      setServerError(error.message || 'Could not save reading.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card" aria-labelledby="reading-form-heading">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
        }}
      >
        <h2 id="reading-form-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
          {editingReading ? 'Edit reading' : 'Log glucose reading'}
        </h2>
        <span className="form-hint">
          {loadingDateInfo
            ? 'Checking day...'
            : `${dateReadings.length}/${MAX_READINGS_PER_DAY} on date`}
        </span>
      </div>

      {serverError && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{serverError}</span>
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '1rem' }}>
          <CheckCircle2 size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{successMessage}</span>
        </div>
      )}

      {isDailyLimitReached && (
        <div className="alert alert-warning" role="status" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>
            Maximum of {MAX_READINGS_PER_DAY} readings already logged for {readingDate}. Edit
            or delete an existing entry to make changes.
          </span>
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="reading-date" className="form-label">
            Reading date
          </label>
          <input
            id="reading-date"
            type="date"
            className={`input${fieldErrors.reading_date ? ' input-error' : ''}`}
            value={readingDate}
            max={today}
            onChange={(e) => {
              setReadingDate(e.target.value);
              setFieldErrors((prev) => ({ ...prev, reading_date: undefined }));
              setServerError('');
              setSuccessMessage('');
            }}
            required
          />
          {fieldErrors.reading_date && (
            <span className="field-error">{fieldErrors.reading_date}</span>
          )}
        </div>

        <div className="form-group">
          <span className="form-label" id="slot-group-label">
            Time slot
          </span>
          <div className="slot-grid" role="group" aria-labelledby="slot-group-label">
            {READING_SLOTS.map((item) => {
              const isOccupied = occupiedSlots.has(item.value);
              const isSelected = slot === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`slot-option${isSelected ? ' selected' : ''}`}
                  disabled={isOccupied}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSlot(item.value);
                    setFieldErrors((prev) => ({ ...prev, slot: undefined }));
                    setServerError('');
                  }}
                >
                  <span className="slot-option-title">{item.label}</span>
                  <span className="slot-option-meta">
                    {isOccupied ? 'Already logged' : isSelected ? 'Selected' : 'Available'}
                  </span>
                </button>
              );
            })}
          </div>
          {fieldErrors.slot && <span className="field-error">{fieldErrors.slot}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="glucose-value" className="form-label">
            Glucose value (mg/dL)
          </label>
          <input
            id="glucose-value"
            type="number"
            inputMode="numeric"
            min={MIN_GLUCOSE_VALUE}
            max={MAX_GLUCOSE_VALUE}
            step="1"
            placeholder="e.g., 112"
            className={`input${fieldErrors.glucose_value ? ' input-error' : ''}`}
            value={glucoseValue}
            onChange={(e) => {
              setGlucoseValue(e.target.value);
              setFieldErrors((prev) => ({ ...prev, glucose_value: undefined }));
              setServerError('');
              setSuccessMessage('');
            }}
            required
          />
          <span className="form-hint">
            Whole number from {MIN_GLUCOSE_VALUE} to {MAX_GLUCOSE_VALUE} mg/dL.
          </span>
          {fieldErrors.glucose_value && (
            <span className="field-error">{fieldErrors.glucose_value}</span>
          )}
        </div>

        <div className="btn-row">
          <button
            type="submit"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={submitting || isDailyLimitReached}
          >
            {editingReading ? <Save size={16} aria-hidden="true" /> : <PlusCircle size={16} aria-hidden="true" />}
            <span>
              {submitting
                ? 'Saving...'
                : editingReading
                  ? 'Save changes'
                  : 'Add reading'}
            </span>
          </button>

          {editingReading && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              <X size={16} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
