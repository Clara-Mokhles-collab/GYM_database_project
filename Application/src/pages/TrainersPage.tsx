import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Dumbbell } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Trainer } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface TrainersPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  specialization: '',
};

export function TrainersPage({ globalSearch, onNotify, onDataChanged }: TrainersPageProps) {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingTrainer, setDeletingTrainer] = useState<Trainer | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveSearch = (localSearch || globalSearch).trim();

  const loadTrainers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (effectiveSearch) params.set('search', effectiveSearch);
      if (specFilter !== 'All') params.set('specialization', specFilter);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest<{ trainers: Trainer[]; specializations: string[] }>(
        `/api/trainers${query}`,
      );
      setTrainers(res.trainers);
      setSpecializations(res.specializations);
    } catch (err: any) {
      setError(err.message || 'Failed to load trainers.');
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, specFilter]);

  useEffect(() => {
    loadTrainers();
  }, [loadTrainers]);

  const openAdd = () => {
    setEditingTrainer(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (t: Trainer) => {
    setEditingTrainer(t);
    setForm({
      name: t.name,
      phone: t.phone,
      email: t.email,
      specialization: t.specialization,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.specialization.trim()) {
      setFormError('All trainer fields are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingTrainer) {
        await apiRequest(`/api/trainers/${editingTrainer.trainer_id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onNotify('success', `Updated trainer ${form.name}.`);
      } else {
        await apiRequest('/api/trainers', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onNotify('success', `Added trainer ${form.name}.`);
      }
      setFormOpen(false);
      await loadTrainers();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to save trainer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTrainer) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/trainers/${deletingTrainer.trainer_id}`, { method: 'DELETE' });
      onNotify('success', `Removed trainer ${deletingTrainer.name}.`);
      setDeletingTrainer(null);
      await loadTrainers();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err.message || 'Unable to delete trainer.');
      setDeletingTrainer(null);
    } finally {
      setDeleting(false);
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
              placeholder="Search trainers by name..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <select
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            aria-label="Filter by specialization"
            className="px-3.5 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
          >
            <option value="All">All Specializations</option>
            {specializations.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Trainer
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadTrainers} />}

      {loading ? (
        <LoadingTableSkeleton rows={5} />
      ) : trainers.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="w-5 h-5" />}
          title="No trainers found"
          description="Add a coach to your roster or clear your specialization filter."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Add Trainer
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
                  <th className="px-5 py-3.5 font-medium">Trainer</th>
                  <th className="px-5 py-3.5 font-medium">Specialization</th>
                  <th className="px-5 py-3.5 font-medium">Phone</th>
                  <th className="px-5 py-3.5 font-medium">Email</th>
                  <th className="px-5 py-3.5 font-medium text-right">Assigned Sessions</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24435F]">
                {trainers.map((t) => (
                  <tr key={t.trainer_id} className="hover:bg-[#102943] transition-colors">
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      #{t.trainer_id}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#F4F8FF]">{t.name}</td>
                    <td className="px-5 py-3.5 text-xs text-[#7DD3FC]">{t.specialization}</td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#F4F8FF]">{t.phone}</td>
                    <td className="px-5 py-3.5 text-xs text-[#A5B8CC]">{t.email}</td>
                    <td className="px-5 py-3.5 text-right font-mono-num text-sm text-[#43B8FF] font-semibold">
                      {t.assigned_sessions_count ?? 0}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#0B1D32] transition-colors"
                          aria-label={`Edit ${t.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTrainer(t)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#F16C78] hover:bg-[#0B1D32] transition-colors"
                          aria-label={`Delete ${t.name}`}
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
        title={editingTrainer ? 'Edit Trainer' : 'Add New Trainer'}
        subtitle="Stored in PostgreSQL trainers table"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#F16C78]/10 border border-[#F16C78]/45 text-xs text-[#F16C78]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Tarek El-Masry"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
              Specialization *
            </label>
            <input
              type="text"
              required
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              placeholder="e.g. Strength & Powerlifting"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Phone *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+20 100 000 0000"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="coach@ironvault.eg"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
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
              {submitting ? 'Saving...' : editingTrainer ? 'Save Changes' : 'Add Trainer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingTrainer)}
        onClose={() => setDeletingTrainer(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete Trainer"
        description={`Remove ${deletingTrainer?.name} from the coaching roster? Trainers with assigned sessions cannot be deleted until sessions are reassigned.`}
      />
    </div>
  );
}
