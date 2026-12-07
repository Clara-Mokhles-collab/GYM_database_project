import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Trash2, Receipt, RotateCcw } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateDisplay, getTodayISO } from '../lib/format';
import type { GymSession, Member, SessionBooking } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface BookingsPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

export function BookingsPage({ globalSearch, onNotify, onDataChanged }: BookingsPageProps) {
  const [bookings, setBookings] = useState<SessionBooking[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [sessions, setSessions] = useState<GymSession[]>([]);
  const [supportedStatuses, setSupportedStatuses] = useState<string[]>([
    'Booked',
    'Attended',
    'Cancelled',
    'No-Show',
  ]);
  const [stats, setStats] = useState({
    total: 0,
    booked: 0,
    attended: 0,
    cancelled: 0,
    no_show: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState('Booked');
  const [bookingDate, setBookingDate] = useState(getTodayISO());
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingBooking, setDeletingBooking] = useState<SessionBooking | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveSearch = (localSearch || globalSearch).trim();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (effectiveSearch) params.set('search', effectiveSearch);
      if (dateFilter) params.set('session_date', dateFilter);
      if (statusFilter !== 'All') params.set('attendance_status', statusFilter);
      const query = params.toString() ? `?${params.toString()}` : '';

      const [bookRes, memRes, sessRes] = await Promise.all([
        apiRequest<{
          bookings: SessionBooking[];
          stats: {
            total: number;
            booked: number;
            attended: number;
            cancelled: number;
            no_show: number;
          };
          supportedStatuses: string[];
        }>(`/api/bookings${query}`),
        apiRequest<{ members: Member[] }>('/api/members'),
        apiRequest<{ sessions: GymSession[] }>('/api/sessions'),
      ]);

      setBookings(bookRes.bookings);
      setStats(bookRes.stats);
      setSupportedStatuses(bookRes.supportedStatuses);
      setMembers(memRes.members);
      setSessions(sessRes.sessions);
    } catch (err: any) {
      setError(err.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, dateFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setMemberId(members[0] ? String(members[0].member_id) : '');
    const openSession = sessions.find((s) => !s.is_full) || sessions[0];
    setSessionId(openSession ? String(openSession.session_id) : '');
    setAttendanceStatus('Booked');
    setBookingDate(getTodayISO());
    setFormError(null);
    setFormOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!memberId || !sessionId || !bookingDate) {
      setFormError('Member, training session, and booking date are required.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          member_id: Number(memberId),
          session_id: Number(sessionId),
          attendance_status: attendanceStatus,
          booking_date: bookingDate,
        }),
      });
      onNotify('success', 'Session booking created.');
      setFormOpen(false);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (booking: SessionBooking, nextStatus: string) => {
    try {
      await apiRequest(`/api/bookings/${booking.booking_id}`, {
        method: 'PUT',
        body: JSON.stringify({ attendance_status: nextStatus }),
      });
      onNotify('success', `Marked ${booking.member_name} as ${nextStatus}.`);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err.message || 'Failed to update attendance status.');
    }
  };

  const handleDelete = async () => {
    if (!deletingBooking) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/bookings/${deletingBooking.booking_id}`, { method: 'DELETE' });
      onNotify('success', `Removed booking #${deletingBooking.booking_id}.`);
      setDeletingBooking(null);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err.message || 'Unable to delete booking.');
      setDeletingBooking(null);
    } finally {
      setDeleting(false);
    }
  };

  const statusColorClass = (status: string) => {
    if (status === 'Attended') return 'text-[#38C995]';
    if (status === 'Booked') return 'text-[#43B8FF]';
    if (status === 'No-Show') return 'text-[#F4B860]';
    return 'text-[#A5B8CC]';
  };

  return (
    <div className="space-y-5">
      {/* Booking Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Total Bookings', value: stats.total, color: 'text-[#F4F8FF]' },
          { label: 'Attended', value: stats.attended, color: 'text-[#38C995]' },
          { label: 'Booked', value: stats.booked, color: 'text-[#43B8FF]' },
          { label: 'No-Show', value: stats.no_show, color: 'text-[#F4B860]' },
          { label: 'Cancelled', value: stats.cancelled, color: 'text-[#A5B8CC]' },
        ].map((st) => (
          <div key={st.label} className="rounded-xl bg-[#142F4B] border border-[#24435F] p-4">
            <span className="text-xs text-[#A5B8CC] block">{st.label}</span>
            <span className={`mt-1 text-xl font-bold font-mono-num block ${st.color}`}>
              {st.value}
            </span>
          </div>
        ))}
      </div>

      {/* Filters & Create */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search member, session, or coach..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by session date"
            className="px-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-xs font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by attendance status"
            className="px-3.5 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          >
            <option value="All">All Statuses</option>
            {supportedStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {(dateFilter || statusFilter !== 'All' || localSearch) && (
            <button
              type="button"
              onClick={() => {
                setDateFilter('');
                setStatusFilter('All');
                setLocalSearch('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#24435F] bg-[#102943] text-xs text-[#A5B8CC] hover:text-[#F4F8FF]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Booking
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingTableSkeleton rows={6} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<Receipt className="w-5 h-5" />}
          title="No session bookings match"
          description="Create a booking for an existing member or clear your active date and attendance filters."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Create Booking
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
                  <th className="px-5 py-3.5 font-medium">Member</th>
                  <th className="px-5 py-3.5 font-medium">Training Session</th>
                  <th className="px-5 py-3.5 font-medium">Trainer</th>
                  <th className="px-5 py-3.5 font-medium">Booked On</th>
                  <th className="px-5 py-3.5 font-medium">Attendance</th>
                  <th className="px-5 py-3.5 font-medium text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24435F]">
                {bookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-[#102943] transition-colors">
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      #{b.booking_id}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-[#F4F8FF] block">{b.member_name}</span>
                      <span className="text-xs font-mono-num text-[#A5B8CC]">{b.member_phone}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-[#F4F8FF] block">{b.session_name}</span>
                      <span className="text-xs font-mono-num text-[#A5B8CC]">
                        {formatDateDisplay(b.session_date)} · {b.start_time}–{b.end_time}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs text-[#F4F8FF] block">{b.trainer_name}</span>
                      <span className="text-[11px] text-[#A5B8CC]">{b.trainer_specialization}</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      {formatDateDisplay(b.booking_date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={b.attendance_status}
                        onChange={(e) => handleStatusUpdate(b, e.target.value)}
                        aria-label={`Attendance status for booking #${b.booking_id}`}
                        className={`px-2.5 py-1.5 rounded-lg bg-[#0B1D32] border border-[#24435F] text-xs font-medium focus:outline-none focus:border-[#2589F4] ${statusColorClass(
                          b.attendance_status,
                        )}`}
                      >
                        {supportedStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeletingBooking(b)}
                        className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#F16C78] hover:bg-[#0B1D32] transition-colors"
                        aria-label={`Delete booking #${b.booking_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
        title="Create Session Booking"
        subtitle="Capacity limits are enforced atomically in PostgreSQL"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#F16C78]/10 border border-[#F16C78]/45 text-xs text-[#F16C78]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Member *</label>
            <select
              required
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id}>
                  {m.name} ({m.phone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Training Session *
            </label>
            <select
              required
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              {sessions.map((s) => (
                <option key={s.session_id} value={s.session_id}>
                  {s.session_name} · {formatDateDisplay(s.session_date)} ({s.booked_count}/
                  {s.capacity}
                  {s.is_full ? ' FULL' : ''})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Initial Status *
              </label>
              <select
                value={attendanceStatus}
                onChange={(e) => setAttendanceStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              >
                {supportedStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Booking Date *
              </label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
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
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingBooking)}
        onClose={() => setDeletingBooking(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete Session Booking"
        description={`Delete booking #${deletingBooking?.booking_id} for ${deletingBooking?.member_name} in ${deletingBooking?.session_name}?`}
      />
    </div>
  );
}
