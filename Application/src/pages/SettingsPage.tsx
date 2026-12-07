import { ShieldCheck, Database, LogOut } from 'lucide-react';
import type { DashboardData } from '../types';

interface SettingsPageProps {
  userName: string;
  userEmail: string;
  dashboard: DashboardData | null;
  onSignOut: () => void;
}

export function SettingsPage({
  userName,
  userEmail,
  dashboard,
  onSignOut,
}: SettingsPageProps) {
  const schemaTables = [
    { name: 'members', count: dashboard?.kpis.totalMembers ?? '—', desc: 'Athlete profiles & demographics' },
    { name: 'trainers', count: dashboard?.kpis.totalTrainers ?? '—', desc: 'Coaches & specializations' },
    { name: 'membership_plans', count: dashboard?.charts.planPopularity.length ?? '—', desc: 'Tier durations & EGP pricing' },
    {
      name: 'subscriptions',
      count:
        dashboard?.charts.subscriptionDistribution.reduce((a, b) => a + b.count, 0) ?? '—',
      desc: 'Enrollments & term dates',
    },
    {
      name: 'payments',
      count:
        dashboard?.charts.revenueByMonth.reduce((a, b) => a + b.payment_count, 0) ?? '—',
      desc: 'EGP financial ledger',
    },
    { name: 'gym_sessions', count: dashboard?.kpis.totalSessions ?? '—', desc: 'Scheduled classes & capacities' },
    { name: 'session_bookings', count: dashboard?.kpis.totalBookings ?? '—', desc: 'Reservations & attendance' },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Admin Account Card */}
      <section className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/src/assets/images/avatar_admin_director_1796585105290.jpg"
              alt="Administrator portrait"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover border border-[#24435F]"
            />
            <div>
              <h2 className="text-lg font-semibold text-[#F4F8FF]">{userName}</h2>
              <p className="text-xs text-[#A5B8CC] mt-0.5">{userEmail}</p>
              <p className="text-xs text-[#38C995] mt-1 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Authenticated Club Administrator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#24435F] bg-[#102943] text-sm font-medium text-[#F4F8FF] hover:border-[#F16C78] hover:text-[#F16C78] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Club Configuration */}
      <section className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
        <h3 className="text-base font-semibold text-[#F4F8FF]">Club Standards</h3>
        <p className="text-xs text-[#A5B8CC] mt-0.5 mb-5">
          Operational rules enforced across IRONVAULT modules
        </p>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[#102943] border border-[#24435F]">
            <dt className="text-xs text-[#A5B8CC]">Primary Currency</dt>
            <dd className="mt-1 font-mono-num font-semibold text-[#43B8FF]">
              Egyptian Pound (EGP)
            </dd>
          </div>
          <div className="p-4 rounded-xl bg-[#102943] border border-[#24435F]">
            <dt className="text-xs text-[#A5B8CC]">Expiration Notice Window</dt>
            <dd className="mt-1 font-mono-num font-semibold text-[#F4B860]">14 Days</dd>
          </div>
          <div className="p-4 rounded-xl bg-[#102943] border border-[#24435F]">
            <dt className="text-xs text-[#A5B8CC]">Referential Integrity</dt>
            <dd className="mt-1 font-semibold text-[#38C995]">Strict Foreign Keys</dd>
          </div>
        </dl>
      </section>

      {/* 7-Table Schema Inventory */}
      <section className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#24435F] bg-[#102943] flex items-center gap-2.5">
          <Database className="w-4 h-4 text-[#43B8FF]" />
          <div>
            <h3 className="text-sm font-semibold text-[#F4F8FF]">PostgreSQL Core Tables</h3>
            <p className="text-xs text-[#A5B8CC]">
              Live row totals across the seven IRONVAULT relational tables
            </p>
          </div>
        </div>
        <div className="divide-y divide-[#24435F]">
          {schemaTables.map((tbl) => (
            <div
              key={tbl.name}
              className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm hover:bg-[#102943] transition-colors"
            >
              <div>
                <span className="font-mono-num text-xs text-[#7DD3FC]">{tbl.name}</span>
                <p className="text-xs text-[#A5B8CC] mt-0.5">{tbl.desc}</p>
              </div>
              <span className="font-mono-num text-sm font-semibold text-[#F4F8FF]">
                {tbl.count} rows
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
