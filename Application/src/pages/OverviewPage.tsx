import {
  Users,
  ClipboardCheck,
  Wallet,
  Dumbbell,
  CalendarClock,
  Receipt,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import type { DashboardData, NavPage } from '../types';
import { formatDateDisplay, formatEGPCompact } from '../lib/format';
import {
  DonutBreakdownChart,
  HorizontalProgressChart,
  VerticalBarChart,
} from '../components/Charts';
import { ErrorBanner } from '../components/StateViews';

interface OverviewPageProps {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (page: NavPage) => void;
}

export function OverviewPage({
  data,
  loading,
  error,
  onRetry,
  onNavigate,
}: OverviewPageProps) {
  if (error) {
    return <ErrorBanner message={error} onRetry={onRetry} />;
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-[#142F4B] border border-[#24435F] p-5 animate-pulse"
            >
              <div className="h-3.5 w-28 bg-[#24435F] rounded mb-5" />
              <div className="h-8 w-36 bg-[#24435F] rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-2xl bg-[#142F4B] border border-[#24435F] animate-pulse" />
          <div className="h-72 rounded-2xl bg-[#142F4B] border border-[#24435F] animate-pulse" />
        </div>
      </div>
    );
  }

  const { kpis, charts, expiringSoon, upcomingSessions } = data;

  const kpiCards = [
    {
      label: 'Total Members',
      value: kpis.totalMembers.toLocaleString(),
      hint: 'Registered athletes in directory',
      icon: Users,
      accent: false,
      target: 'members' as NavPage,
    },
    {
      label: 'Active Subscriptions',
      value: kpis.activeSubscriptions.toLocaleString(),
      hint:
        kpis.overdueActiveSubscriptions > 0
          ? `${kpis.storedActiveSubscriptions} stored Active · ${kpis.overdueActiveSubscriptions} past end date`
          : `${kpis.storedActiveSubscriptions} verified within date range`,
      icon: ClipboardCheck,
      accent: true,
      target: 'subscriptions' as NavPage,
    },
    {
      label: 'Total Revenue',
      value: formatEGPCompact(kpis.totalRevenue),
      hint: 'Cumulative recorded payments',
      icon: Wallet,
      accent: true,
      target: 'payments' as NavPage,
    },
    {
      label: 'Total Trainers',
      value: kpis.totalTrainers.toLocaleString(),
      hint: 'Active coaching roster',
      icon: Dumbbell,
      accent: false,
      target: 'trainers' as NavPage,
    },
    {
      label: 'Total Training Sessions',
      value: kpis.totalSessions.toLocaleString(),
      hint: 'Scheduled club sessions',
      icon: CalendarClock,
      accent: false,
      target: 'sessions' as NavPage,
    },
    {
      label: 'Total Bookings',
      value: kpis.totalBookings.toLocaleString(),
      hint: 'Session reservations logged',
      icon: Receipt,
      accent: false,
      target: 'bookings' as NavPage,
    },
  ];

  const subColors: Record<string, string> = {
    Active: '#2589F4',
    'Active (Past End Date)': '#F4B860',
    Expired: '#43658A',
  };

  const attendanceColors: Record<string, string> = {
    Attended: '#38C995',
    Booked: '#2589F4',
    'No-Show': '#F4B860',
    Cancelled: '#43658A',
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="group text-left rounded-2xl bg-[#142F4B] border border-[#24435F] hover:border-[#2589F4] p-5 transition-colors duration-150"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#A5B8CC]">{card.label}</span>
                <div
                  className={`p-2 rounded-lg border ${
                    card.accent
                      ? 'bg-[#2589F4]/15 border-[#2589F4]/40 text-[#43B8FF]'
                      : 'bg-[#102943] border-[#24435F] text-[#7DD3FC]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl sm:text-3xl font-bold font-mono-num text-[#F4F8FF] tracking-tight">
                {card.value}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[#A5B8CC]">
                <span className="truncate">{card.hint}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#A5B8CC] group-hover:text-[#43B8FF] group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F8FF]">Revenue Overview</h2>
              <p className="text-xs text-[#A5B8CC] mt-0.5">
                Monthly EGP collections grouped by payment date
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-medium text-[#43B8FF] hover:text-[#7DD3FC] hover:underline whitespace-nowrap shrink-0"
            >
              View Ledger
            </button>
          </div>
          <VerticalBarChart
            data={charts.revenueByMonth.map((m) => ({
              label: m.label,
              value: m.revenue,
              sublabel: `${m.payment_count} payment(s)`,
            }))}
            valueFormatter={(v) => formatEGPCompact(v)}
            accentColor="#2589F4"
            emptyText="No payment records recorded yet."
          />
        </div>

        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F4F8FF]">Subscription Distribution</h2>
            <p className="text-xs text-[#A5B8CC] mt-0.5">
              Stored status verified against end dates
            </p>
          </div>
          <div className="my-auto py-4">
            <DonutBreakdownChart
              segments={charts.subscriptionDistribution.map((s) => ({
                label: s.status_bucket,
                value: s.count,
                color: subColors[s.status_bucket] || '#43B8FF',
              }))}
              centerValue={charts.subscriptionDistribution.reduce((a, b) => a + b.count, 0)}
              centerLabel="Subscriptions"
              emptyText="No subscriptions found."
            />
          </div>
          {kpis.overdueActiveSubscriptions > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('subscriptions')}
              className="mt-2 flex items-center gap-2 text-xs text-[#F4B860] hover:underline text-left"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {kpis.overdueActiveSubscriptions} subscription(s) flagged as Active past end date
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Secondary Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F8FF]">Membership Plan Popularity</h2>
              <p className="text-xs text-[#A5B8CC] mt-0.5">Subscriptions enrolled per tier</p>
            </div>
          </div>
          <HorizontalProgressChart
            items={charts.planPopularity.map((p, idx) => ({
              label: p.plan_name,
              value: p.subscription_count,
              meta: formatEGPCompact(p.price),
              highlight: idx === 0,
            }))}
            unit=" subs"
            emptyText="No membership plans configured."
          />
        </div>

        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F8FF]">Session Booking Statistics</h2>
              <p className="text-xs text-[#A5B8CC] mt-0.5">Active bookings vs session capacity</p>
            </div>
          </div>
          <HorizontalProgressChart
            items={charts.sessionBookingStats.slice(0, 5).map((s) => ({
              label: s.session_name,
              value: s.booking_count,
              max: s.capacity,
              meta: formatDateDisplay(s.session_date),
              highlight: s.booking_count >= s.capacity,
            }))}
            emptyText="No training sessions scheduled."
          />
        </div>

        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F4F8FF]">Attendance Overview</h2>
            <p className="text-xs text-[#A5B8CC] mt-0.5">Attended vs booked & other statuses</p>
          </div>
          <div className="my-auto py-4">
            <DonutBreakdownChart
              segments={charts.attendanceOverview.map((a) => ({
                label: a.attendance_status,
                value: a.count,
                color: attendanceColors[a.attendance_status] || '#43B8FF',
              }))}
              centerValue={kpis.totalBookings}
              centerLabel="Bookings"
              emptyText="No bookings recorded yet."
            />
          </div>
        </div>
      </section>

      {/* Operational Lists */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F8FF]">Approaching Expiration</h2>
              <p className="text-xs text-[#A5B8CC] mt-0.5">Subscriptions ending within 14 days</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subscriptions')}
              className="text-xs font-medium text-[#43B8FF] hover:text-[#7DD3FC] hover:underline"
            >
              Manage All
            </button>
          </div>
          {expiringSoon.length === 0 ? (
            <p className="text-sm text-[#A5B8CC] py-6 text-center">
              No subscriptions expiring within the next 14 days.
            </p>
          ) : (
            <div className="divide-y divide-[#24435F]">
              {expiringSoon.map((item) => (
                <div
                  key={item.subscription_id}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#F4F8FF] truncate">{item.member_name}</p>
                    <p className="text-xs text-[#A5B8CC] truncate">
                      {item.plan_name} · Ends {formatDateDisplay(item.end_date)}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs text-[#F4B860] shrink-0">
                    {item.days_remaining}d left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F8FF]">Upcoming Training Sessions</h2>
              <p className="text-xs text-[#A5B8CC] mt-0.5">Next scheduled club classes</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="text-xs font-medium text-[#43B8FF] hover:text-[#7DD3FC] hover:underline"
            >
              View Schedule
            </button>
          </div>
          {upcomingSessions.length === 0 ? (
            <p className="text-sm text-[#A5B8CC] py-6 text-center">
              No upcoming sessions scheduled.
            </p>
          ) : (
            <div className="divide-y divide-[#24435F]">
              {upcomingSessions.map((sess) => {
                const isFull = sess.booked_count >= sess.capacity;
                return (
                  <div
                    key={sess.session_id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#F4F8FF] truncate">{sess.session_name}</p>
                      <p className="text-xs text-[#A5B8CC] truncate">
                        {sess.trainer_name} · {formatDateDisplay(sess.session_date)} ·{' '}
                        <span className="font-mono-num">
                          {sess.start_time}–{sess.end_time}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`font-mono-num text-xs shrink-0 ${
                        isFull ? 'text-[#F4B860] font-semibold' : 'text-[#38C995]'
                      }`}
                    >
                      {sess.booked_count}/{sess.capacity}
                      {isFull ? ' · Full' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
