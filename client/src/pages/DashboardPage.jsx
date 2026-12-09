import { AlertCircle, BarChart3 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import { MAX_READINGS_PER_DAY } from '../constants/slots';
import { useAuth } from '../context/AuthContext';
import { readingsApi, reportsApi } from '../services/api';
import { formatDisplayDate, getLocalTodayString } from '../utils/dateUtils';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getLocalTodayString();

  const [readings, setReadings] = useState([]);
  const [todaySummary, setTodaySummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ date: '', slot: '' });
  const [editingReading, setEditingReading] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listData, dailyData] = await Promise.all([
        readingsApi.list({
          date: filters.date || undefined,
          slot: filters.slot || undefined,
          limit: 100,
        }),
        reportsApi.daily(today),
      ]);
      setReadings(listData.readings || []);
      setTodaySummary(dailyData.summary || null);
    } catch (err) {
      setError(err.message || 'Unable to load readings.');
    } finally {
      setLoading(false);
    }
  }, [filters, today]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData, refreshTrigger]);

  function handleSaved() {
    setEditingReading(null);
    setRefreshTrigger((prev) => prev + 1);
  }

  async function handleConfirmDelete() {
    if (!deleteCandidate) return;
    setIsDeleting(true);
    setError('');
    try {
      await readingsApi.remove(deleteCandidate.id);
      if (editingReading?.id === deleteCandidate.id) {
        setEditingReading(null);
      }
      setDeleteCandidate(null);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err) {
      setError(err.message || 'Failed to delete reading.');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <main className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            Today ({formatDisplayDate(today)}) &mdash; track up to {MAX_READINGS_PER_DAY}{' '}
            slots per day.
          </p>
        </div>

        <Link to="/reports" className="btn btn-secondary">
          <BarChart3 size={16} aria-hidden="true" />
          <span>View reports</span>
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="summary-grid" aria-label="Today's summary">
        <div className="stat-card">
          <div className="stat-label">Today&apos;s readings</div>
          <div className="stat-value">
            {todaySummary?.count ?? 0}
            <span className="stat-unit">/ {MAX_READINGS_PER_DAY}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today&apos;s average</div>
          <div className="stat-value">
            {todaySummary?.average !== null && todaySummary?.average !== undefined ? (
              <>
                {todaySummary.average}
                <span className="stat-unit">mg/dL</span>
              </>
            ) : (
              '—'
            )}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today&apos;s min</div>
          <div className="stat-value">
            {todaySummary?.min !== null && todaySummary?.min !== undefined ? (
              <>
                {todaySummary.min}
                <span className="stat-unit">mg/dL</span>
              </>
            ) : (
              '—'
            )}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today&apos;s max</div>
          <div className="stat-value">
            {todaySummary?.max !== null && todaySummary?.max !== undefined ? (
              <>
                {todaySummary.max}
                <span className="stat-unit">mg/dL</span>
              </>
            ) : (
              '—'
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <ReadingForm
          editingReading={editingReading}
          onCancelEdit={() => setEditingReading(null)}
          onSaved={handleSaved}
          refreshTrigger={refreshTrigger}
        />

        <ReadingsTable
          readings={readings}
          loading={loading}
          filters={filters}
          onFilterChange={setFilters}
          onClearFilters={() => setFilters({ date: '', slot: '' })}
          onEdit={(reading) => setEditingReading(reading)}
          onRequestDelete={(reading) => setDeleteCandidate(reading)}
          editingId={editingReading?.id}
        />
      </div>

      <ConfirmModal
        reading={deleteCandidate}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      <DisclaimerBanner />
    </main>
  );
}
