import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, CalendarClock, AlertCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateDisplay, getTodayISO } from '../lib/format';
import type { GymSession, Trainer } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface SessionsPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

export function SessionsPage({ globalSearch, onNotify, onDataChanged }: SessionsPageProps) {
  const [sessions, setSessions] = useState<GymSession[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [trainerFilter, setTrainerFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<GymSession | null>(null);
  const [trainerId, setTrainerId] = useState('');
  const [sessionName, setSessionName] = useState('');
  const [sessionDate, setSessionDate] = useState(getTodayISO());
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('18:00');
  const [capacity, setCapacity] = useState('10');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingSession, setDeletingSession] = useState<GymSession | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveSearch = (localSearch || globalSearch).trim();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (effectiveSearch) params.set('search', effectiveSearch);
      if (trainerFilter) params.set('trainer_id', trainerFilter);
      if (dateFilter) params.set('date', dateFilter);
      const query = params.toString() ? `?${params.toString()}` : '';

      const [sessRes, trainRes] = await Promise.all([
        apiRequest<{ sessions: GymSession[] }>(`/api/sessions${query}`),
        apiRequest<{ trainers: Trainer[] }>('/api/trainers'),
      ]);
      setSessions(sessRes.sessions);
      setTrainers(trainRes.trainers);
    } catch (err: any) {
      setError(err.message || 'Failed to load training sessions.');
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, trainerFilter, dateFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdd = () => {
    setEditingSession(null);
    setTrainerId(trainers[0] ? String(trainers[0].trainer_id) : '');
    setSessionName('');
    setSessionDate(getTodayISO());
    setStartTime('17:00');
    setEndTime('18:00');
    setCapacity('10');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (s: GymSession) => {
    setEditingSession(s);
    setTrainerId(String(s.trainer_id));
    setSessionName(s.session_name);
    setSessionDate(s.session_date);
    setStartTime(s.start_time);
    setEndTime(s.end_time);
    setCapacity(String(s.capacity));
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cap = Number(capacity);
    if (!trainerId || !sessionName.trim() || !sessionDate || !startTime || !endTime) {
      setFormError('All training session fields are required.');
      return;
    }
    if (endTime <= startTime) {
      setFormError('End time must be later than start time.');
      return;
    }
    if (!Number.isInteger(cap) || cap <= 0) {
      setFormError('Capacity must be a positive whole number.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        trainer_id: Number(trainerId),
        session_name: sessionName.trim(),
        session_date: sessionDate,
        start_time: startTime,
        end_time: endTime,
        capacity: cap,
      };
      if (editingSession) {
        await apiRequest(`/api/sessions/${editingSession.session_id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify('success', `Updated session "${payload.session_name}".`);
      } else {
        await apiRequest('/api/sessions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('success', `Scheduled session "${payload.session_name}".`);
      }
      setFormOpen(false);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to save training session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingSession) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/sessions/${deletingSession.session_id}`, { method: 'DELETE' });
      onNotify('success', `Deleted session "${deletingSession.session_name}".`);
      setDeletingSession(null);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err.message || 'Unable to delete training session.');
      setDeletingSession(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search session or trainer..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <select
            value={trainerFilter}
            onChange={(e) => setTrainerFilter(e.target.value)}
            aria-label="Filter by trainer"
            className="px-3.5 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          >
            <option value="">All Trainers</option>
            {trainers.map((t) => (
              <option key={t.trainer_id} value={t.trainer_id}>
                {t.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by session date"
            className="px-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-xs font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          />
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Schedule Session
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingTableSkeleton rows={6} />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-5 h-5" />}
          title="No training sessions found"
          description="Schedule a training session with an existing coach or clear your active filters."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Schedule Session
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#102943] text-xs text-[#A5B8CC] border-b border-[#24435F]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">ID</th>
                  <th className="px-5 py-3.5 font-medium">Session</th>
                  <th className="px-5 py-3.5 font-medium">Trainer</th>
                  <th className="px-5 py-3.5 font-medium">Date & Time</th>
                  <th className="px-5 py-3.5 font-medium">Bookings / Capacity</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24435F]">
                {sessions.map((s) => (
                  <tr key={s.session_id} className="hover:bg-[#102943] transition-colors">
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      #{s.session_id}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#F4F8FF]">{s.session_name}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-[#F4F8FF] block">{s.trainer_name}</span>
                      <span className="text-xs text-[#A5B8CC]">{s.trainer_specialization}</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs">
                      <span className="text-[#F4F8FF] block">
                        {formatDateDisplay(s.session_date)}
                      </span>
                      <span className="text-[#A5B8CC]">
                        {s.start_time} – {s.end_time}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-mono-num text-xs font-semibold ${
                            s.is_full ? 'text-[#F4B860]' : 'text-[#38C995]'
                          }`}
                        >
                          {s.booked_count} / {s.capacity}
                        </span>
                        {s.is_full && (
                          <span className="inline-flex items-center gap-1 text-xs text-[#F4B860]">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Fully Booked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#0B1D32]"
                          aria-label={`Edit ${s.session_name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSession(s)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#F16C78] hover:bg-[#0B1D32]"
                          aria-label={`Delete ${s.session_name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSession ? 'Edit Training Session' : 'Schedule Training Session'}
        subtitle="End time must be later than start time and capacity must be positive"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#F16C78]/10 border border-[#F16C78]/45 text-xs text-[#F16C78]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Session Name *
            </label>
            <input
              type="text"
              required
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="e.g. Olympic Barbell Mechanics"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Trainer *</label>
            <select
              required
              value={trainerId}
              onChange={(e) => setTrainerId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              {trainers.map((t) => (
                <option key={t.trainer_id} value={t.trainer_id}>
                  {t.name} ({t.specialization})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Session Date *
              </label>
              <input
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Capacity *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Start Time *
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                End Time *
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#24435F]">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-lg text-sm text-[#A5B8CC] hover:text-[#F4F8FF] border border-[#24435F] bg-[#102943]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#2589F4] text-[#F4F8FF] hover:bg-[#43B8FF] hover:text-[#081525] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingSession ? 'Save Changes' : 'Schedule Session'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingSession)}
        onClose={() => setDeletingSession(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete Training Session"
        description={`Delete "${deletingSession?.session_name}"? Sessions with existing member bookings cannot be deleted due to foreign key constraints.`}
      />
    </div>
  );
}
