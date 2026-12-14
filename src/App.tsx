import React, { useEffect, useState } from 'react';
import {
  Crown,
  Database,
  Gift,
  Home,
  ShieldCheck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './contexts/AppContext';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView, NavTab } from './components/DashboardView';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { RewardsEventsView } from './components/RewardsEventsView';
import { MembershipView } from './components/MembershipView';
import { ProfileView } from './components/ProfileView';
import { AdminPanelView } from './components/AdminPanelView';
import { AnimeAvatar } from './components/AnimeAvatar';
import { AdMonetizationSection } from './components/AdMonetizationSection';

const MainShell: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    isEmailVerified,
    isAdmin,
    mode,
    account,
    notice,
    clearNotice,
    loadingData,
  } = useApp();

  const [activeTab, setActiveTab] = useState<NavTab>('home');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => clearNotice(), 5000);
    return () => clearTimeout(timer);
  }, [notice, clearNotice]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-sky-200 border-t-sky-500 animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Connecting DATA SELL PRO...</p>
        </div>
      </div>
    );
  }

  // Show Auth screen when in Live mode without a verified authenticated user
  if (mode === 'live' && (!firebaseUser || !isEmailVerified)) {
    return <AuthScreen />;
  }

  if (!account) {
    return (
      <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-sky-200 border-t-sky-500 animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            {loadingData ? 'Syncing your wallet ledger...' : 'Preparing your profile...'}
          </p>
        </div>
      </div>
    );
  }

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'marketplace', label: 'Market', icon: Database },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'rewards', label: 'Rewards', icon: Gift },
    { id: 'membership', label: 'VIP', icon: Crown },
    { id: 'profile', label: 'Avatar', icon: User },
    ...(isAdmin && mode === 'live' ? [{ id: 'admin' as const, label: 'Admin', icon: ShieldCheck }] : []),
  ];

  const mobileTabs = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F8FBFF] via-[#EFF6FF] to-[#FFFFFF] text-slate-900 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 border-r border-sky-100 bg-white/85 backdrop-blur-md p-5 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-2">
            <span className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              DATA SELL PRO
            </span>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full px-3.5 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 transition-all min-h-[44px] ${
                    active
                      ? 'btn-pink-gradient shadow-sm'
                      : 'text-slate-600 hover:bg-sky-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="rounded-2xl bg-sky-50/80 border border-sky-100 p-3 flex items-center gap-3 text-left hover:border-sky-300 transition-colors"
        >
          <AnimeAvatar config={account.avatarConfig} size={40} />
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">{account.displayName}</p>
            <p className="text-[11px] text-sky-600 font-semibold tabular-nums">
              ₹{account.walletBalance.toFixed(2)}
            </p>
          </div>
        </button>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-8">
        {/* Compact Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 glass-nav border-b border-sky-100 px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md:hidden text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              DATA SELL PRO
            </span>
            <span className="hidden md:inline text-sm font-bold text-slate-900 capitalize whitespace-nowrap">
              {navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <button type="button" onClick={() => setActiveTab('marketplace')} className="hover:text-sky-600 whitespace-nowrap">
              Marketplace
            </button>
            <button type="button" onClick={() => setActiveTab('rewards')} className="hover:text-sky-600 whitespace-nowrap">
              Surveys & Spin
            </button>
            <button type="button" onClick={() => setActiveTab('membership')} className="hover:text-sky-600 whitespace-nowrap">
              Membership
            </button>
            <button type="button" onClick={() => setActiveTab('profile')} className="hover:text-sky-600 whitespace-nowrap">
              Avatar Studio
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('wallet')}
              className="btn-pink-gradient px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap min-h-[38px] tabular-nums"
            >
              Wallet ₹{account.walletBalance.toFixed(0)}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="md:hidden rounded-full"
              aria-label="Open Profile"
            >
              <AnimeAvatar config={account.avatarConfig} size={36} />
            </button>
          </div>
        </header>

        {/* Toast Notification */}
        {notice && (
          <div className="px-4 sm:px-8 pt-4 max-w-6xl w-full mx-auto">
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 border ${
                notice.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : notice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-sky-50 border-sky-200 text-sky-800'
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={clearNotice} aria-label="Dismiss notification">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Active View */}
        <main className="p-4 sm:p-8 max-w-6xl w-full mx-auto flex-1">
          {activeTab === 'home' && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === 'marketplace' && (
            <MarketplaceView onNavigateMembership={() => setActiveTab('membership')} />
          )}
          {activeTab === 'wallet' && (
            <WalletView onNavigateMembership={() => setActiveTab('membership')} />
          )}
          {activeTab === 'rewards' && <RewardsEventsView />}
          {activeTab === 'membership' && <MembershipView />}
          {activeTab === 'profile' && <ProfileView />}
          {activeTab === 'admin' && <AdminPanelView />}
        </main>

        <AdMonetizationSection />
      </div>

      {/* Android-First Fixed Bottom Tab Bar (Mobile Only) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-nav border-t border-sky-100 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-bold tracking-tight transition-colors ${
                  active ? 'text-sky-600' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
