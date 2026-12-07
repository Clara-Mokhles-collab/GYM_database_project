import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Eye, CreditCard, RotateCcw } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateDisplay, formatEGP, getTodayISO } from '../lib/format';
import type { Payment, Subscription } from '../types';
import { Modal } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface PaymentsPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

export function PaymentsPage({ globalSearch, onNotify, onDataChanged }: PaymentsPageProps) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [supportedMethods, setSupportedMethods] = useState<string[]>([
    'Cash',
    'Card',
    'Bank Transfer',
    'InstaPay',
  ]);
  const [totals, setTotals] = useState({
    filtered_total: 0,
    filtered_count: 0,
    overall_total: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [subscriptionId, setSubscriptionId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [viewingPayment, setViewingPayment] = useState<Payment | null>(null);

  const effectiveSearch = (localSearch || globalSearch).trim();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (effectiveSearch) params.set('search', effectiveSearch);
      if (methodFilter !== 'All') params.set('method', methodFilter);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      const query = params.toString() ? `?${params.toString()}` : '';

      const [payRes, subsRes] = await Promise.all([
        apiRequest<{
          payments: Payment[];
          totals: { filtered_total: number; filtered_count: number; overall_total: number };
          supportedMethods: string[];
        }>(`/api/payments${query}`),
        apiRequest<{ subscriptions: Subscription[] }>('/api/subscriptions'),
      ]);

      setPayments(payRes.payments);
      setTotals(payRes.totals);
      setSupportedMethods(payRes.supportedMethods);
      setSubscriptions(subsRes.subscriptions);
    } catch (err: any) {
      setError(err.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, methodFilter, fromDate, toDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openRecord = () => {
    const firstSub = subscriptions[0];
    setSubscriptionId(firstSub ? String(firstSub.subscription_id) : '');
    setAmount(firstSub ? String(firstSub.plan_price) : '');
    setPaymentDate(getTodayISO());
    setPaymentMethod(supportedMethods[0] || 'Card');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubscriptionChange = (newId: string) => {
    setSubscriptionId(newId);
    const sub = subscriptions.find((s) => String(s.subscription_id) === newId);
    if (sub && !amount) {
      setAmount(String(sub.plan_price));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const numAmount = Number(amount);
    if (!subscriptionId || !Number.isFinite(numAmount) || numAmount <= 0 || !paymentDate) {
      setFormError('Subscription, positive EGP amount, and payment date are required.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          subscription_id: Number(subscriptionId),
          amount: numAmount,
          payment_date: paymentDate,
          payment_method: paymentMethod,
        }),
      });
      onNotify('success', `Recorded payment of ${formatEGP(numAmount)}.`);
      setFormOpen(false);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Revenue Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
          <span className="text-xs text-[#A5B8CC]">Total Recorded Revenue</span>
          <div className="mt-2 text-2xl font-bold font-mono-num text-[#43B8FF]">
            {formatEGP(totals.overall_total)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
          <span className="text-xs text-[#A5B8CC]">Filtered Revenue</span>
          <div className="mt-2 text-2xl font-bold font-mono-num text-[#F4F8FF]">
            {formatEGP(totals.filtered_total)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
          <span className="text-xs text-[#A5B8CC]">Matching Transactions</span>
          <div className="mt-2 text-2xl font-bold font-mono-num text-[#7DD3FC]">
            {totals.filtered_count}
          </div>
        </div>
      </div>

      {/* Filters & Action */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search member, plan, or ID..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            aria-label="Filter by payment method"
            className="px-3.5 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          >
            <option value="All">All Methods</option>
            {supportedMethods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From payment date"
            className="px-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-xs font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To payment date"
            className="px-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-xs font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          />

          {(methodFilter !== 'All' || fromDate || toDate || localSearch) && (
            <button
              type="button"
              onClick={() => {
                setMethodFilter('All');
                setFromDate('');
                setToDate('');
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
          onClick={openRecord}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Record Payment
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <LoadingTableSkeleton rows={6} />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-5 h-5" />}
          title="No payments found"
          description="Record a payment against an existing subscription or adjust your date and method filters."
          action={
            <button
              type="button"
              onClick={openRecord}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Record First Payment
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#102943] text-xs text-[#A5B8CC] border-b border-[#24435F]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Payment ID</th>
                  <th className="px-5 py-3.5 font-medium">Member</th>
                  <th className="px-5 py-3.5 font-medium">Subscription</th>
                  <th className="px-5 py-3.5 font-medium">Method</th>
                  <th className="px-5 py-3.5 font-medium">Date</th>
                  <th className="px-5 py-3.5 font-medium text-right">Amount (EGP)</th>
                  <th className="px-5 py-3.5 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24435F]">
                {payments.map((p) => (
                  <tr key={p.payment_id} className="hover:bg-[#102943] transition-colors">
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      #{p.payment_id}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#F4F8FF]">{p.member_name}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-[#F4F8FF] block">{p.plan_name}</span>
                      <span className="text-xs font-mono-num text-[#A5B8CC]">
                        Sub #{p.subscription_id} · {p.subscription_status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#7DD3FC]">{p.payment_method}</td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      {formatDateDisplay(p.payment_date)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-num font-semibold text-[#38C995]">
                      {formatEGP(p.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingPayment(p)}
                        className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#0B1D32] transition-colors"
                        aria-label={`View payment #${p.payment_id}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Record Payment"
        subtitle="Logs a new EGP transaction against an existing subscription"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#F16C78]/10 border border-[#F16C78]/45 text-xs text-[#F16C78]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Subscription *
            </label>
            <select
              required
              value={subscriptionId}
              onChange={(e) => handleSubscriptionChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              {subscriptions.map((s) => (
                <option key={s.subscription_id} value={s.subscription_id}>
                  #{s.subscription_id} — {s.member_name} · {s.plan_name} ({s.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Amount (EGP) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Payment Date *
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Payment Method *
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            >
              {supportedMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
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
              {submitting ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Details Modal */}
      <Modal
        open={Boolean(viewingPayment)}
        onClose={() => setViewingPayment(null)}
        title={`Payment #${viewingPayment?.payment_id ?? ''}`}
        subtitle="Verified PostgreSQL ledger record"
      >
        {viewingPayment && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Member</dt>
              <dd className="mt-1 font-medium text-[#F4F8FF]">{viewingPayment.member_name}</dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Amount</dt>
              <dd className="mt-1 font-mono-num font-bold text-[#38C995]">
                {formatEGP(viewingPayment.amount)}
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Payment Date</dt>
              <dd className="mt-1 font-mono-num text-[#F4F8FF]">
                {formatDateDisplay(viewingPayment.payment_date)}
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Payment Method</dt>
              <dd className="mt-1 text-[#7DD3FC]">{viewingPayment.payment_method}</dd>
            </div>
            <div className="sm:col-span-2 p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Linked Subscription</dt>
              <dd className="mt-1 text-[#F4F8FF]">
                #{viewingPayment.subscription_id} · {viewingPayment.plan_name} (
                {viewingPayment.subscription_status})
              </dd>
              <p className="text-xs font-mono-num text-[#A5B8CC] mt-1">
                Term: {formatDateDisplay(viewingPayment.subscription_start_date)} –{' '}
                {formatDateDisplay(viewingPayment.subscription_end_date)}
              </p>
            </div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
