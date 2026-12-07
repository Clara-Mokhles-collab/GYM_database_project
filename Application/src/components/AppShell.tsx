import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  CreditCard,
  CalendarClock,
  Receipt,
  ClipboardCheck,
  BarChart3,
  Settings,
  Layers,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import type { NavPage, DashboardData } from '../types';

export const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'trainers', label: 'Trainers', icon: Dumbbell },
  { id: 'plans', label: 'Membership Plans', icon: Layers },
  { id: 'subscriptions', label: 'Subscriptions', icon: ClipboardCheck },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'sessions', label: 'Training Sessions', icon: CalendarClock },
  { id: 'bookings', label: 'Bookings', icon: Receipt },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AppShellProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  userEmail: string;
  userName: string;
  onSignOut: () => void;
  alertsData: DashboardData | null;
  children: ReactNode;
}

export function AppShell({
  activePage,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  userEmail,
  userName,
  onSignOut,
  alertsData,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const currentItem = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  const expiringCount = alertsData?.expiringSoon?.length || 0;
  const mismatchCount = alertsData?.kpis?.overdueActiveSubscriptions || 0;
  const fullSessions = (alertsData?.upcomingSessions || []).filter(
    (s) => s.booked_count >= s.capacity,
  );
  const totalAlerts = expiringCount + (mismatchCount > 0 ? 1 : 0) + fullSessions.length;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-6 border-b border-[#24435F] flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onNavigate('overview');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2589F4] rounded-lg"
        >
          <div className="w-9 h-9 rounded-lg bg-[#2589F4] text-[#F4F8FF] flex items-center justify-center font-display font-bold text-lg tracking-tighter shrink-0">
            IV
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-wide text-[#F4F8FF] block leading-none">
              IRONVAULT
            </span>
            <span className="text-[11px] text-[#7DD3FC] mt-1 block">Club Administration</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-[#A5B8CC] hover:text-[#F4F8FF]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary sidebar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-[#2589F4] text-[#F4F8FF] font-semibold'
                  : 'text-[#A5B8CC] hover:text-[#F4F8FF] hover:bg-[#102943]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F4F8FF]' : 'text-[#43B8FF]/80'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#24435F]">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#A5B8CC] hover:text-[#F4F8FF] hover:bg-[#102943] transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#081525] text-[#F4F8FF] flex">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#0B1D32] border-r border-[#24435F] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#081525]/80"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0B1D32] border-r border-[#24435F] h-full z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#081525]/95 backdrop-blur-xs border-b border-[#24435F] px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Mobile toggle + Breadcrumb & Page Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-[#24435F] bg-[#102943] text-[#F4F8FF] hover:border-[#2589F4]"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-[#A5B8CC]">
                  <button
                    type="button"
                    onClick={() => onNavigate('overview')}
                    className="hover:text-[#43B8FF] transition-colors"
                  >
                    IRONVAULT
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[#7DD3FC] truncate">{currentItem.label}</span>
                </div>
                <h1 className="text-lg sm:text-xl font-semibold text-[#F4F8FF] tracking-tight truncate">
                  {currentItem.label}
                </h1>
              </div>
            </div>

            {/* Right: Search, Notifications, Admin Profile */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative hidden md:block w-64">
                <Search className="w-4 h-4 text-[#A5B8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => onGlobalSearchChange(e.target.value)}
                  placeholder={`Filter ${currentItem.label.toLowerCase()}...`}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#102943] border border-[#24435F] text-sm text-[#F4F8FF] placeholder-[#A5B8CC] focus:outline-none focus:border-[#2589F4] transition-colors"
                />
              </div>

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((v) => !v);
                    setProfileMenuOpen(false);
                  }}
                  className="relative p-2.5 rounded-lg bg-[#102943] border border-[#24435F] text-[#F4F8FF] hover:border-[#2589F4] transition-colors"
                  aria-label="Operational alerts"
                >
                  <Bell className="w-4 h-4" />
                  {totalAlerts > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2589F4] text-[#F4F8FF] text-[10px] font-bold font-mono-num flex items-center justify-center">
                      {totalAlerts}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#142F4B] border border-[#24435F] shadow-2xl p-4 z-40">
                    <div className="flex items-center justify-between pb-3 border-b border-[#24435F]">
                      <span className="text-sm font-semibold text-[#F4F8FF]">
                        Club Alerts
                      </span>
                      <span className="text-xs font-mono-num text-[#7DD3FC]">
                        {totalAlerts} items
                      </span>
                    </div>
                    <div className="py-2 space-y-2.5 max-h-72 overflow-y-auto">
                      {mismatchCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('subscriptions');
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left p-2.5 rounded-lg bg-[#102943] border border-[#F4B860]/35 hover:border-[#F4B860] transition-colors"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#F4B860]">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{mismatchCount} subscription(s) marked Active past end date</span>
                          </div>
                        </button>
                      )}

                      {(alertsData?.expiringSoon || []).map((sub) => (
                        <button
                          key={sub.subscription_id}
                          type="button"
                          onClick={() => {
                            onNavigate('subscriptions');
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left p-2.5 rounded-lg bg-[#102943] border border-[#24435F] hover:border-[#2589F4] transition-colors"
                        >
                          <p className="text-xs font-medium text-[#F4F8FF]">
                            {sub.member_name} · {sub.plan_name}
                          </p>
                          <p className="text-[11px] text-[#A5B8CC] mt-0.5 font-mono-num">
                            Ends {sub.end_date} ({sub.days_remaining}d remaining)
                          </p>
                        </button>
                      ))}

                      {fullSessions.map((sess) => (
                        <button
                          key={sess.session_id}
                          type="button"
                          onClick={() => {
                            onNavigate('sessions');
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left p-2.5 rounded-lg bg-[#102943] border border-[#24435F] hover:border-[#2589F4] transition-colors"
                        >
                          <p className="text-xs font-medium text-[#F4F8FF]">
                            {sess.session_name} is at full capacity
                          </p>
                          <p className="text-[11px] text-[#A5B8CC] mt-0.5 font-mono-num">
                            {sess.session_date} · {sess.booked_count}/{sess.capacity} booked
                          </p>
                        </button>
                      ))}

                      {totalAlerts === 0 && (
                        <p className="text-xs text-[#A5B8CC] py-4 text-center">
                          No pending subscription or capacity alerts.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Administrator Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((v) => !v);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-lg bg-[#102943] border border-[#24435F] hover:border-[#2589F4] transition-colors"
                >
                  <img
                    src="/src/assets/images/avatar_admin_director_1796585105290.jpg"
                    alt="Administrator avatar"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-md object-cover bg-[#0B1D32]"
                  />
                  <div className="hidden sm:block text-left">
                    <span className="text-xs font-medium text-[#F4F8FF] block leading-tight max-w-[130px] truncate">
                      {userName}
                    </span>
                    <span className="text-[11px] text-[#7DD3FC] block leading-tight">
                      Administrator
                    </span>
                  </div>
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#142F4B] border border-[#24435F] shadow-2xl p-2 z-40">
                    <div className="px-3 py-2 border-b border-[#24435F] mb-1">
                      <p className="text-xs font-medium text-[#F4F8FF] truncate">{userName}</p>
                      <p className="text-[11px] text-[#A5B8CC] truncate">{userEmail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('settings');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#F4F8FF] hover:bg-[#102943] transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#7DD3FC]" />
                      Account & Club Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#F16C78] hover:bg-[#102943] transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
