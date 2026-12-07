import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Layers } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatEGP } from '../lib/format';
import type { MembershipPlan } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface PlansPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

const emptyForm = {
  plan_name: '',
  duration_months: '1',
  price: '',
};

export function PlansPage({ globalSearch, onNotify, onDataChanged }: PlansPageProps) {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingPlan, setDeletingPlan] = useState<MembershipPlan | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ plans: MembershipPlan[] }>('/api/plans');
      setPlans(res.plans);
    } catch (err: any) {
      setError(err.message || 'Failed to load membership plans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const filteredPlans = plans.filter((p) =>
    globalSearch.trim()
      ? p.plan_name.toLowerCase().includes(globalSearch.trim().toLowerCase())
      : true,
  );

  const openAdd = () => {
    setEditingPlan(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (p: MembershipPlan) => {
    setEditingPlan(p);
    setForm({
      plan_name: p.plan_name,
      duration_months: String(p.duration_months),
      price: String(p.price),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const dur = Number(form.duration_months);
    const prc = Number(form.price);
    if (!form.plan_name.trim()) {
      setFormError('Plan name is required.');
      return;
    }
    if (!Number.isInteger(dur) || dur <= 0) {
      setFormError('Duration must be a positive whole number of months.');
      return;
    }
    if (!Number.isFinite(prc) || prc <= 0) {
      setFormError('Price must be a positive amount in EGP.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        plan_name: form.plan_name.trim(),
        duration_months: dur,
        price: prc,
      };
      if (editingPlan) {
        await apiRequest(`/api/plans/${editingPlan.plan_id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify('success', `Updated plan ${payload.plan_name}.`);
      } else {
        await apiRequest('/api/plans', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('success', `Created plan ${payload.plan_name}.`);
      }
      setFormOpen(false);
      await loadPlans();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to save plan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingPlan) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/plans/${deletingPlan.plan_id}`, { method: 'DELETE' });
      onNotify('success', `Deleted plan ${deletingPlan.plan_name}.`);
      setDeletingPlan(null);
      await loadPlans();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err.message || 'Unable to delete plan.');
      setDeletingPlan(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F4F8FF]">Membership Tiers</h2>
          <p className="text-xs text-[#A5B8CC] mt-0.5">
            Pricing in Egyptian Pounds (EGP) with live subscription enrollment counts
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Plan
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadPlans} />}

      {loading ? (
        <LoadingTableSkeleton rows={4} />
      ) : filteredPlans.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-5 h-5" />}
          title="No membership plans configured"
          description="Create your first membership tier to start enrolling club members."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Create Plan
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredPlans.map((plan) => {
              const monthlyEquivalent = plan.price / plan.duration_months;
              const isLinked = (plan.subscription_count ?? 0) > 0;
              return (
                <div
                  key={plan.plan_id}
                  className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6 flex flex-col justify-between hover:border-[#2589F4]/70 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-mono-num text-[#A5B8CC]">
                          Plan #{plan.plan_id} · {plan.duration_months}{' '}
                          {plan.duration_months === 1 ? 'month' : 'months'}
                        </span>
                        <h3 className="text-lg font-semibold text-[#F4F8FF] mt-1">
                          {plan.plan_name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(plan)}
                          className="p-1.5 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#102943] transition-colors"
                          aria-label={`Edit ${plan.plan_name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPlan(plan)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isLinked
                              ? 'text-[#24435F] hover:text-[#F4B860]'
                              : 'text-[#A5B8CC] hover:text-[#F16C78] hover:bg-[#102943]'
                          }`}
                          aria-label={`Delete ${plan.plan_name}`}
                          title={
                            isLinked
                              ? 'Referenced by existing subscriptions'
                              : 'Delete plan'
                          }
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-5 pb-5 border-b border-[#24435F]">
                      <div className="text-2xl font-bold font-mono-num text-[#43B8FF]">
                        {formatEGP(plan.price)}
                      </div>
                      <p className="text-xs font-mono-num text-[#A5B8CC] mt-1">
                        {formatEGP(monthlyEquivalent)} / month effective rate
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-[#A5B8CC]">Total Subscriptions</span>
                    <span className="font-mono-num text-[#F4F8FF] font-semibold">
                      {plan.subscription_count ?? 0}{' '}
                      <span className="text-[#38C995] font-normal">
                        ({plan.active_subscription_count ?? 0} active)
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#24435F] bg-[#102943]">
              <h3 className="text-sm font-semibold text-[#F4F8FF]">Plan Registry Table</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0B1D32]/60 text-xs text-[#A5B8CC] border-b border-[#24435F]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Plan ID</th>
                    <th className="px-5 py-3 font-medium">Plan Name</th>
                    <th className="px-5 py-3 font-medium text-right">Duration</th>
                    <th className="px-5 py-3 font-medium text-right">Price (EGP)</th>
                    <th className="px-5 py-3 font-medium text-right">Subscriptions</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24435F]">
                  {filteredPlans.map((p) => (
                    <tr key={p.plan_id} className="hover:bg-[#102943] transition-colors">
                      <td className="px-5 py-3 font-mono-num text-xs text-[#A5B8CC]">
                        #{p.plan_id}
                      </td>
                      <td className="px-5 py-3 font-medium text-[#F4F8FF]">{p.plan_name}</td>
                      <td className="px-5 py-3 text-right font-mono-num text-xs text-[#A5B8CC]">
                        {p.duration_months} mo
                      </td>
                      <td className="px-5 py-3 text-right font-mono-num text-sm text-[#F4F8FF]">
                        {formatEGP(p.price)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-num text-xs text-[#43B8FF]">
                        {p.subscription_count ?? 0}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#0B1D32]"
                            aria-label={`Edit ${p.plan_name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPlan(p)}
                            className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#F16C78] hover:bg-[#0B1D32]"
                            aria-label={`Delete ${p.plan_name}`}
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
        </>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPlan ? 'Edit Membership Plan' : 'New Membership Plan'}
        subtitle="Stored in PostgreSQL membership_plans table"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#F16C78]/10 border border-[#F16C78]/45 text-xs text-[#F16C78]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Plan Name *</label>
            <input
              type="text"
              required
              value={form.plan_name}
              onChange={(e) => setForm({ ...form, plan_name: e.target.value })}
              placeholder="e.g. Quarterly Performance"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Duration (Months) *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={form.duration_months}
                onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Price (EGP) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="4500.00"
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
              {submitting ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingPlan)}
        onClose={() => setDeletingPlan(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete Membership Plan"
        description={`Attempt to delete "${deletingPlan?.plan_name}"? Plans referenced by existing member subscriptions will be blocked by PostgreSQL foreign key constraints.`}
      />
    </div>
  );
}
