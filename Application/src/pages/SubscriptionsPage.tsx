import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  ClipboardCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { addMonthsToDate, formatDateDisplay, getTodayISO } from '../lib/format';
import type { Member, MembershipPlan, Subscription } from '../types';
import { Modal } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface SubscriptionsPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

export function SubscriptionsPage({
  globalSearch,
  onNotify,
  onDataChanged,
}: SubscriptionsPageProps) {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [memberId, setMemberId] = useState('');
  const [planId, setPlanId] = useState('');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<'Active' | 'Expired'>('Active');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const effectiveSearch = (localSearch || globalSearch).trim();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (effectiveSearch) params.set('search', effectiveSearch);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      const query = params.toString() ? `?${params.toString()}` : '';

      const [subsRes, membersRes, plansRes] = await Promise.all([
        apiRequest<{ subscriptions: Subscription[] }>(`/api/subscriptions${query}`),
        apiRequest<{ members: Member[] }>('/api/members'),
        apiRequest<{ plans: MembershipPlan[] }>('/api/plans'),
      ]);

      setSubscriptions(subsRes.subscriptions);
      setMembers(membersRes.members);
      setPlans(plansRes.plans);
    } catch (err: any) {
      setError(err.message || 'Failed to load subscriptions.');
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPlan = plans.find((p) => String(p.plan_id) === planId);
  const autoCalculatedEnd = selectedPlan
    ? addMonthsToDate(startDate, selectedPlan.duration_months)
    : '';

  const openCreate = () => {
    setEditingSub(null);
    const defaultMember = members[0] ? String(members[0].member_id) : '';
    const defaultPlan = plans[0] ? String(plans[0].plan_id) : '';
    const today = getTodayISO();
    setMemberId(defaultMember);
    setPlanId(defaultPlan);
    setStartDate(today);
    setEndDate(plans[0] ? addMonthsToDate(today, plans[0].duration_months) : today);
    setStatus('Active');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (sub: Subscription) => {
    setEditingSub(sub);
    setMemberId(String(sub.member_id));
    setPlanId(String(sub.plan_id));
    setStartDate(sub.start_date);
    setEndDate(sub.end_date);
    setStatus(sub.status);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!memberId || !planId || !startDate) {
      setFormError('Member, membership plan, and start date are required.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingSub) {
        if (!endDate || endDate < startDate) {
          setFormError('End date must be on or after the start date.');
          setSubmitting(false);
          return;
        }
        await apiRequest(`/api/subscriptions/${editingSub.subscription_id}`, {
          method: 'PUT',
          body: JSON.stringify({
            member_id: Number(memberId),
            plan_id: Number(planId),
            start_date: startDate,
            end_date: endDate,
            status,
          }),
        });
        onNotify('success', `Updated subscription #${editingSub.subscription_id}.`);
      } else {
        await apiRequest('/api/subscriptions', {
          method: 'POST',
          body: JSON.stringify({
            member_id: Number(memberId),
            plan_id: Number(planId),
            start_date: startDate,
            status,
          }),
        });
        onNotify('success', 'Created new subscription with plan-calculated end date.');
      }
      setFormOpen(false);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to save subscription.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search by member or plan..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#102943] border border-[#24435F]">
            {['All', 'Active', 'Expired', 'Expiring Soon', 'Mismatch'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab
                    ? 'bg-[#2589F4] text-[#F4F8FF] font-semibold'
                    : 'text-[#A5B8CC] hover:text-[#F4F8FF]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Subscription
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingTableSkeleton rows={6} />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="w-5 h-5" />}
          title="No subscriptions found"
          description="Enroll a member into a membership plan or adjust your status filter."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Create Subscription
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
                  <th className="px-5 py-3.5 font-medium">Plan</th>
                  <th className="px-5 py-3.5 font-medium">Start Date</th>
                  <th className="px-5 py-3.5 font-medium">End Date</th>
                  <th className="px-5 py-3.5 font-medium">Stored vs Date Status</th>
                  <th className="px-5 py-3.5 font-medium text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24435F]">
                {subscriptions.map((sub) => {
                  const expiringSoon =
                    sub.date_evaluation === 'Expiring Soon' && sub.status === 'Active';

                  return (
                    <tr
                      key={sub.subscription_id}
                      className={`hover:bg-[#102943] transition-colors ${
                        sub.status_mismatch
                          ? 'bg-[#F4B860]/[0.05]'
                          : expiringSoon
                            ? 'bg-[#2589F4]/[0.06]'
                            : ''
                      }`}
                    >
                      <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                        #{sub.subscription_id}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-medium text-[#F4F8FF] block">{sub.member_name}</span>
                        <span className="text-xs text-[#A5B8CC]">{sub.member_email}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-[#F4F8FF] block">{sub.plan_name}</span>
                        <span className="text-xs font-mono-num text-[#A5B8CC]">
                          {sub.duration_months} mo
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                        {formatDateDisplay(sub.start_date)}
                      </td>
                      <td className="px-5 py-3.5 font-mono-num text-xs">
                        <span className="text-[#F4F8FF] block">
                          {formatDateDisplay(sub.end_date)}
                        </span>
                        {expiringSoon && (
                          <span className="inline-flex items-center gap-1 text-[#F4B860] mt-0.5">
                            <Clock className="w-3 h-3" />
                            {sub.days_remaining}d left
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              sub.status === 'Active' ? 'text-[#38C995]' : 'text-[#A5B8CC]'
                            }`}
                          >
                            {sub.status === 'Active' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            Stored: {sub.status}
                          </span>
                          {sub.status_mismatch ? (
                            <span className="inline-flex items-center gap-1 text-[#F4B860]">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              Discrepancy: {sub.date_evaluation}
                            </span>
                          ) : (
                            <span className="text-[#A5B8CC]">{sub.date_evaluation}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(sub)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#0B1D32] transition-colors"
                          aria-label={`Edit subscription #${sub.subscription_id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSub ? `Edit Subscription #${editingSub.subscription_id}` : 'New Subscription'}
        subtitle={
          editingSub
            ? 'Update dates, plan, or stored status'
            : 'End date is automatically calculated from plan duration'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Membership Plan *
            </label>
            <select
              required
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              {plans.map((p) => (
                <option key={p.plan_id} value={p.plan_id}>
                  {p.plan_name} — {p.duration_months} mo ({p.price.toLocaleString()} EGP)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            {editingSub ? (
              <div>
                <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                  End Date *
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                  Calculated End Date
                </label>
                <div className="px-3.5 py-2.5 rounded-lg bg-[#0B1D32] border border-[#24435F] text-sm font-mono-num text-[#7DD3FC]">
                  {autoCalculatedEnd ? formatDateDisplay(autoCalculatedEnd) : '—'}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Stored Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Expired')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
            </select>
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
              {submitting
                ? 'Saving...'
                : editingSub
                  ? 'Save Changes'
                  : 'Create Subscription'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
