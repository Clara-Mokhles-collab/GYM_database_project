import { useCallback, useEffect, useState } from 'react';
import { Calendar, Filter, RotateCcw, Award, TrendingUp, Users, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateDisplay, formatEGP, formatEGPCompact } from '../lib/format';
import type { ReportsData } from '../types';
import { VerticalBarChart, DonutBreakdownChart } from '../components/Charts';
import { ErrorBanner, LoadingTableSkeleton } from '../components/StateViews';

export function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const loadReports = useCallback(async (from: string, to: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest<ReportsData>(`/api/reports${query}`);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load business insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports('', '');
  }, [loadReports]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    loadReports(fromDate, toDate);
  };

  const handleReset = () => {
    setFromDate('');
    setToDate('');
    loadReports('', '');
  };

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <form
        onSubmit={handleApply}
        className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#F4F8FF]">SQL Business Insights</h2>
          <p className="text-xs text-[#A5B8CC] mt-0.5">
            Live aggregations across revenue, retention, trainer utilization, and attendance
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-[#A5B8CC] mb-1">From Date</label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-xs font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A5B8CC] mb-1">To Date</label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-xs font-mono-num text-[#F4F8FF] focus:outline-none focus:border-[#2589F4]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2589F4] text-[#F4F8FF] text-xs font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors"
          >
            <Filter className="w-3.5 h-3.5" />
            Apply Filter
          </button>

          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24435F] bg-[#102943] text-xs font-medium text-[#A5B8CC] hover:text-[#F4F8FF] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </form>

      {error && <ErrorBanner message={error} onRetry={() => loadReports(fromDate, toDate)} />}

      {loading && !data ? (
        <LoadingTableSkeleton rows={6} />
      ) : (
        data && (
          <>
            {/* Executive Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
                <div className="flex items-center justify-between text-xs text-[#A5B8CC]">
                  <span>Most Popular Plan</span>
                  <Award className="w-4 h-4 text-[#43B8FF]" />
                </div>
                <p className="mt-2.5 text-lg font-semibold text-[#F4F8FF] truncate">
                  {data.mostPopularPlan ? data.mostPopularPlan.plan_name : '—'}
                </p>
                <p className="mt-1 text-xs font-mono-num text-[#7DD3FC]">
                  {data.mostPopularPlan
                    ? `${data.mostPopularPlan.subscription_count} subscriptions`
                    : 'No subscriptions'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
                <div className="flex items-center justify-between text-xs text-[#A5B8CC]">
                  <span>Average Plan Price</span>
                  <TrendingUp className="w-4 h-4 text-[#7DD3FC]" />
                </div>
                <p className="mt-2.5 text-2xl font-bold font-mono-num text-[#F4F8FF]">
                  {formatEGP(data.averagePlanPrice)}
                </p>
                <p className="mt-1 text-xs text-[#A5B8CC]">Across {data.popularPlans.length} tiers</p>
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
                <div className="flex items-center justify-between text-xs text-[#A5B8CC]">
                  <span>Session Attendance Rate</span>
                  <Users className="w-4 h-4 text-[#38C995]" />
                </div>
                <p className="mt-2.5 text-2xl font-bold font-mono-num text-[#38C995]">
                  {data.attendance.attendanceRate}%
                </p>
                <p className="mt-1 text-xs font-mono-num text-[#A5B8CC]">
                  {data.attendance.attended} attended · {data.attendance.no_show} no-show
                </p>
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-5">
                <div className="flex items-center justify-between text-xs text-[#A5B8CC]">
                  <span>Active vs Expired Subs</span>
                  <AlertTriangle className="w-4 h-4 text-[#F4B860]" />
                </div>
                <p className="mt-2.5 text-2xl font-bold font-mono-num text-[#F4F8FF]">
                  {data.subscriptionCounts.truly_active}{' '}
                  <span className="text-sm font-normal text-[#A5B8CC]">
                    / {data.subscriptionCounts.stored_expired} expired
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#F4B860]">
                  {data.subscriptionCounts.active_past_due > 0
                    ? `${data.subscriptionCounts.active_past_due} stored Active past end date`
                    : 'All Active dates verified'}
                </p>
              </div>
            </div>

            {/* Revenue By Month Chart + Attendance Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-2xl bg-[#142F4B] border border-[#24435F] p-6">
                <h3 className="text-base font-semibold text-[#F4F8FF]">Total Revenue by Month</h3>
                <p className="text-xs text-[#A5B8CC] mt-0.5 mb-4">
                  Aggregated EGP payments per calendar month
                </p>
                <VerticalBarChart
                  data={data.revenueByMonth.map((r) => ({
                    label: r.label,
                    value: r.revenue,
                    sublabel: `${r.transactions} payments`,
                  }))}
                  valueFormatter={(v) => formatEGPCompact(v)}
                  accentColor="#2589F4"
                  emptyText="No payments found in the selected date window."
                />
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-semibold text-[#F4F8FF]">Attendance Distribution</h3>
                  <p className="text-xs text-[#A5B8CC] mt-0.5">
                    Filtered session booking outcomes
                  </p>
                </div>
                <div className="my-auto py-4">
                  <DonutBreakdownChart
                    segments={[
                      { label: 'Attended', value: data.attendance.attended, color: '#38C995' },
                      { label: 'Booked', value: data.attendance.booked, color: '#2589F4' },
                      { label: 'No-Show', value: data.attendance.no_show, color: '#F4B860' },
                      { label: 'Cancelled', value: data.attendance.cancelled, color: '#43658A' },
                    ]}
                    centerValue={`${data.attendance.attendanceRate}%`}
                    centerLabel="Attendance"
                    emptyText="No bookings in this date range."
                  />
                </div>
              </div>
            </div>

            {/* Data Tables Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#24435F] bg-[#102943]">
                  <h3 className="text-sm font-semibold text-[#F4F8FF]">
                    Membership Plan Performance
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B1D32]/60 text-xs text-[#A5B8CC] border-b border-[#24435F]">
                      <tr>
                        <th className="px-5 py-3 font-medium">Plan</th>
                        <th className="px-5 py-3 font-medium text-right">Price</th>
                        <th className="px-5 py-3 font-medium text-right">Subs</th>
                        <th className="px-5 py-3 font-medium text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24435F]">
                      {data.popularPlans.map((p) => (
                        <tr key={p.plan_id} className="hover:bg-[#102943]">
                          <td className="px-5 py-3 text-[#F4F8FF] font-medium">
                            {p.plan_name}
                            <span className="text-xs text-[#A5B8CC] ml-2 font-mono-num">
                              {p.duration_months}m
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#A5B8CC]">
                            {formatEGPCompact(p.price)}
                          </td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#43B8FF]">
                            {p.subscription_count}
                          </td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#F4F8FF]">
                            {formatEGPCompact(p.total_revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#24435F] bg-[#102943]">
                  <h3 className="text-sm font-semibold text-[#F4F8FF]">
                    Trainers by Assigned Sessions
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B1D32]/60 text-xs text-[#A5B8CC] border-b border-[#24435F]">
                      <tr>
                        <th className="px-5 py-3 font-medium">Trainer</th>
                        <th className="px-5 py-3 font-medium">Specialization</th>
                        <th className="px-5 py-3 font-medium text-right">Sessions</th>
                        <th className="px-5 py-3 font-medium text-right">Attendees</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24435F]">
                      {data.topTrainersBySessions.map((t) => (
                        <tr key={t.trainer_id} className="hover:bg-[#102943]">
                          <td className="px-5 py-3 text-[#F4F8FF] font-medium">{t.name}</td>
                          <td className="px-5 py-3 text-xs text-[#A5B8CC]">{t.specialization}</td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#43B8FF]">
                            {t.session_count}
                          </td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#F4F8FF]">
                            {t.total_attendees}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#24435F] bg-[#102943]">
                  <h3 className="text-sm font-semibold text-[#F4F8FF]">
                    Members with Most Subscriptions
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B1D32]/60 text-xs text-[#A5B8CC] border-b border-[#24435F]">
                      <tr>
                        <th className="px-5 py-3 font-medium">Member</th>
                        <th className="px-5 py-3 font-medium text-right">Subscriptions</th>
                        <th className="px-5 py-3 font-medium text-right">Latest End Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24435F]">
                      {data.topMembersBySubscriptions.map((m) => (
                        <tr key={m.member_id} className="hover:bg-[#102943]">
                          <td className="px-5 py-3">
                            <p className="text-[#F4F8FF] font-medium">{m.name}</p>
                            <p className="text-xs text-[#A5B8CC]">{m.email}</p>
                          </td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#43B8FF]">
                            {m.subscription_count}
                          </td>
                          <td className="px-5 py-3 text-right font-mono-num text-xs text-[#A5B8CC]">
                            {formatDateDisplay(m.latest_end_date)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#24435F] bg-[#102943]">
                  <h3 className="text-sm font-semibold text-[#F4F8FF]">
                    Most Booked Training Sessions
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B1D32]/60 text-xs text-[#A5B8CC] border-b border-[#24435F]">
                      <tr>
                        <th className="px-5 py-3 font-medium">Session</th>
                        <th className="px-5 py-3 font-medium">Trainer</th>
                        <th className="px-5 py-3 font-medium text-right">Booked / Cap</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24435F]">
                      {data.mostBookedSessions.map((s) => (
                        <tr key={s.session_id} className="hover:bg-[#102943]">
                          <td className="px-5 py-3">
                            <p className="text-[#F4F8FF] font-medium">{s.session_name}</p>
                            <p className="text-xs text-[#A5B8CC] font-mono-num">
                              {formatDateDisplay(s.session_date)}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-xs text-[#A5B8CC]">{s.trainer_name}</td>
                          <td className="px-5 py-3 text-right font-mono-num text-[#43B8FF]">
                            {s.booking_count} / {s.capacity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Members Without Any Bookings */}
            <div className="rounded-2xl bg-[#142F4B] border border-[#24435F] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#24435F] bg-[#102943] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#F4F8FF]">
                    Members Without Any Bookings
                  </h3>
                  <p className="text-xs text-[#A5B8CC] mt-0.5">
                    Outreach list identified via LEFT JOIN where booking_id IS NULL
                  </p>
                </div>
                <span className="font-mono-num text-xs text-[#7DD3FC]">
                  {data.membersWithoutBookings.length} members
                </span>
              </div>
              {data.membersWithoutBookings.length === 0 ? (
                <p className="p-6 text-sm text-[#A5B8CC]">
                  Every registered member has at least one session booking.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B1D32]/60 text-xs text-[#A5B8CC] border-b border-[#24435F]">
                      <tr>
                        <th className="px-5 py-3 font-medium">ID</th>
                        <th className="px-5 py-3 font-medium">Member Name</th>
                        <th className="px-5 py-3 font-medium">Phone</th>
                        <th className="px-5 py-3 font-medium">Email</th>
                        <th className="px-5 py-3 font-medium">Gender</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24435F]">
                      {data.membersWithoutBookings.map((m) => (
                        <tr key={m.member_id} className="hover:bg-[#102943]">
                          <td className="px-5 py-3 font-mono-num text-xs text-[#A5B8CC]">
                            #{m.member_id}
                          </td>
                          <td className="px-5 py-3 font-medium text-[#F4F8FF]">{m.name}</td>
                          <td className="px-5 py-3 font-mono-num text-xs text-[#A5B8CC]">
                            {m.phone}
                          </td>
                          <td className="px-5 py-3 text-xs text-[#A5B8CC]">{m.email}</td>
                          <td className="px-5 py-3 text-xs text-[#7DD3FC]">{m.gender}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  );
}
