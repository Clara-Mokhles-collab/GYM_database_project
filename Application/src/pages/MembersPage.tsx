import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, Users } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateDisplay } from '../lib/format';
import type { Member } from '../types';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

interface MembersPageProps {
  globalSearch: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  date_of_birth: '',
  gender: 'Male' as 'Male' | 'Female',
};

export function MembersPage({ globalSearch, onNotify, onDataChanged }: MembersPageProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [viewingMember, setViewingMember] = useState<Member | null>(null);
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveSearch = (localSearch || globalSearch).trim();

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (effectiveSearch) params.set('search', effectiveSearch);
      if (genderFilter !== 'All') params.set('gender', genderFilter);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest<{ members: Member[] }>(`/api/members${query}`);
      setMembers(res.members);
    } catch (err: any) {
      setError(err.message || 'Failed to load members.');
    } finally {
      setLoading(false);
    }
  }, [effectiveSearch, genderFilter]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const openAdd = () => {
    setEditingMember(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (m: Member) => {
    setEditingMember(m);
    setForm({
      name: m.name,
      phone: m.phone,
      email: m.email,
      date_of_birth: m.date_of_birth,
      gender: m.gender,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.date_of_birth) {
      setFormError('All required member fields must be completed.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingMember) {
        await apiRequest(`/api/members/${editingMember.member_id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onNotify('success', `Updated member ${form.name}.`);
      } else {
        await apiRequest('/api/members', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onNotify('success', `Added member ${form.name}.`);
      }
      setFormOpen(false);
      await loadMembers();
      onDataChanged();
    } catch (err: any) {
      setFormError(err.message || 'Unable to save member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingMember) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/members/${deletingMember.member_id}`, { method: 'DELETE' });
      onNotify('success', `Deleted member ${deletingMember.name}.`);
      setDeletingMember(null);
      await loadMembers();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err.message || 'Unable to delete member.');
      setDeletingMember(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#102943] border border-[#24435F]">
            {['All', 'Male', 'Female'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  genderFilter === g
                    ? 'bg-[#2589F4] text-[#F4F8FF] font-semibold'
                    : 'text-[#A5B8CC] hover:text-[#F4F8FF]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadMembers} />}

      {loading ? (
        <LoadingTableSkeleton rows={6} />
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No members match your filters"
          description="Add a new club member or clear your active search and gender filters."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold"
            >
              Add First Member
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
                  <th className="px-5 py-3.5 font-medium">Phone</th>
                  <th className="px-5 py-3.5 font-medium">Email</th>
                  <th className="px-5 py-3.5 font-medium">Date of Birth</th>
                  <th className="px-5 py-3.5 font-medium">Gender</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24435F]">
                {members.map((m) => (
                  <tr key={m.member_id} className="hover:bg-[#102943] transition-colors">
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      #{m.member_id}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-[#F4F8FF] block">{m.name}</span>
                      <span className="text-xs text-[#A5B8CC] font-mono-num">
                        {m.subscriptions_count ?? 0} subs · {m.bookings_count ?? 0} bookings
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#F4F8FF]">{m.phone}</td>
                    <td className="px-5 py-3.5 text-xs text-[#A5B8CC]">{m.email}</td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#A5B8CC]">
                      {formatDateDisplay(m.date_of_birth)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#7DD3FC]">{m.gender}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingMember(m)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#F4F8FF] hover:bg-[#0B1D32] transition-colors"
                          aria-label={`View ${m.name}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#43B8FF] hover:bg-[#0B1D32] transition-colors"
                          aria-label={`Edit ${m.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingMember(m)}
                          className="p-2 rounded-lg text-[#A5B8CC] hover:text-[#F16C78] hover:bg-[#0B1D32] transition-colors"
                          aria-label={`Delete ${m.name}`}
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

      {/* Add / Edit Member Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingMember ? 'Edit Member Profile' : 'Register New Member'}
        subtitle="Stored directly in the PostgreSQL members table"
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
              placeholder="e.g. Karim El-Sayed"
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
                placeholder="member@email.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">
                Date of Birth *
              </label>
              <input
                type="date"
                required
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B8CC] mb-1.5">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as 'Male' | 'Female' })
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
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
              {submitting ? 'Saving...' : editingMember ? 'Save Changes' : 'Create Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Details Modal */}
      <Modal
        open={Boolean(viewingMember)}
        onClose={() => setViewingMember(null)}
        title={viewingMember?.name || 'Member Details'}
        subtitle={`Member ID #${viewingMember?.member_id ?? ''}`}
      >
        {viewingMember && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Email Address</dt>
              <dd className="mt-1 text-[#F4F8FF] break-all">{viewingMember.email}</dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Phone Number</dt>
              <dd className="mt-1 font-mono-num text-[#F4F8FF]">{viewingMember.phone}</dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Date of Birth</dt>
              <dd className="mt-1 font-mono-num text-[#F4F8FF]">
                {formatDateDisplay(viewingMember.date_of_birth)}
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Gender</dt>
              <dd className="mt-1 text-[#7DD3FC]">{viewingMember.gender}</dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Subscriptions</dt>
              <dd className="mt-1 font-mono-num text-[#43B8FF] font-semibold">
                {viewingMember.subscriptions_count ?? 0}
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-[#102943] border border-[#24435F]">
              <dt className="text-xs text-[#A5B8CC]">Session Bookings</dt>
              <dd className="mt-1 font-mono-num text-[#F4F8FF] font-semibold">
                {viewingMember.bookings_count ?? 0}
              </dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete Member"
        description={`Are you sure you want to delete ${deletingMember?.name}? Members with active or historical subscriptions or bookings cannot be deleted due to database foreign key protection.`}
      />
    </div>
  );
}
