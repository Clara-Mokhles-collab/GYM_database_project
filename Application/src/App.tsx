import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import { apiRequest } from './lib/api';
import type { DashboardData, NavPage } from './types';
import { AppShell } from './components/AppShell';
import { ToastStack, type ToastItem } from './components/Toast';
import { OverviewPage } from './pages/OverviewPage';
import { MembersPage } from './pages/MembersPage';
import { TrainersPage } from './pages/TrainersPage';
import { PlansPage } from './pages/PlansPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { SessionsPage } from './pages/SessionsPage';
import { BookingsPage } from './pages/BookingsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const data = await apiRequest<DashboardData>('/api/dashboard');
      setDashboardData(data);
    } catch (err: any) {
      setDashboardError(err.message || 'Failed to load dashboard overview.');
    } finally {
      setDashboardLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadDashboard();
    } else {
      setDashboardData(null);
    }
  }, [user, loadDashboard]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: any) {
      setAuthError(err?.message || 'Sign-in was cancelled or failed. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActivePage('overview');
    setGlobalSearch('');
  };

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    setGlobalSearch('');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#081525] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[#A5B8CC]">
          <div className="w-8 h-8 rounded-lg bg-[#2589F4] text-[#F4F8FF] font-display font-bold flex items-center justify-center">
            IV
          </div>
          <span>Initializing IRONVAULT...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#081525] text-[#F4F8FF] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-[#142F4B] border border-[#24435F] p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-7">
            <div className="w-10 h-10 rounded-xl bg-[#2589F4] text-[#F4F8FF] font-display font-bold text-xl flex items-center justify-center">
              IV
            </div>
            <div>
              <span className="font-display font-bold text-xl tracking-wide text-[#F4F8FF] block leading-none">
                IRONVAULT
              </span>
              <span className="text-xs text-[#7DD3FC] mt-1 block">
                Gym Operations & Analytics Platform
              </span>
            </div>
          </div>

          <h1 className="text-2xl font-semibold text-[#F4F8FF] tracking-tight text-balance">
            Administrator Access
          </h1>
          <p className="text-sm text-[#A5B8CC] mt-2 leading-relaxed">
            Sign in with your Google administrator account to manage club members, trainers,
            plans, subscriptions, EGP payments, and session attendance.
          </p>

          {authError && (
            <div className="mt-5 p-3.5 rounded-xl bg-[#F16C78]/10 border border-[#F16C78]/45 text-xs text-[#F16C78]">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#2589F4] text-[#F4F8FF] text-sm font-semibold hover:bg-[#43B8FF] hover:text-[#081525] transition-colors disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{signingIn ? 'Authenticating...' : 'Sign in with Google'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="mt-5 text-xs text-[#A5B8CC] text-center">
            Protected by Firebase Authentication · Connected to PostgreSQL
          </p>
        </div>
      </div>
    );
  }

  const userName = user.displayName || user.email?.split('@')[0] || 'Operations Director';
  const userEmail = user.email || 'admin@ironvault.eg';

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={handleNavigate}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        userEmail={userEmail}
        userName={userName}
        onSignOut={handleSignOut}
        alertsData={dashboardData}
      >
        {activePage === 'overview' && (
          <OverviewPage
            data={dashboardData}
            loading={dashboardLoading}
            error={dashboardError}
            onRetry={loadDashboard}
            onNavigate={handleNavigate}
          />
        )}
        {activePage === 'members' && (
          <MembersPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'trainers' && (
          <TrainersPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'plans' && (
          <PlansPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'subscriptions' && (
          <SubscriptionsPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'payments' && (
          <PaymentsPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'sessions' && (
          <SessionsPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'bookings' && (
          <BookingsPage
            globalSearch={globalSearch}
            onNotify={notify}
            onDataChanged={loadDashboard}
          />
        )}
        {activePage === 'reports' && <ReportsPage />}
        {activePage === 'settings' && (
          <SettingsPage
            userName={userName}
            userEmail={userEmail}
            dashboard={dashboardData}
            onSignOut={handleSignOut}
          />
        )}
      </AppShell>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
