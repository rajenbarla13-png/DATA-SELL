import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Crown,
  Database,
  Flame,
  Gamepad2,
  Gift,
  PlusCircle,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AnimeAvatar } from './AnimeAvatar';
import { DataSellAnalysisCard } from './DataSellAnalysisCard';

export type NavTab = 'home' | 'marketplace' | 'wallet' | 'rewards' | 'membership' | 'profile' | 'admin';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

function formatDate(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? ts : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  return 'Recent';
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { account, mode, listings, transactions, claimDailyCheckIn, showNotice } = useApp();
  if (!account) return null;

  const today = new Date().toISOString().slice(0, 10);
  const checkedInToday = account.lastCheckInDate === today;

  const handleDailyBonus = async () => {
    try {
      await claimDailyCheckIn();
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to claim check-in.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Clarity Banner */}
      {mode === 'demo' ? (
        <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs font-medium text-sky-900">
            <span className="font-bold">Demo Sandbox Mode:</span> Balances and vouchers shown here are simulated for testing and separate from real-money Firestore accounts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="text-xs font-bold text-sky-700 hover:underline whitespace-nowrap self-start sm:self-auto"
          >
            Test Instant Redeem →
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-sky-100 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Live Firestore Ledger:</span> Every rupee shown reflects verified deposits, approved datasets, and completed rewards.
          </p>
          <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">Verified Account</span>
        </div>
      )}

      {/* Primary Hero Fintech Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#0C4A6E] to-[#0284C7] text-white p-6 sm:p-8 shadow-xl shadow-sky-900/15">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <AnimeAvatar config={account.avatarConfig} size={52} />
              <div>
                <p className="text-xs text-sky-200">
                  {account.membershipTier.toUpperCase()} MEMBER · {account.referralCode}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{account.displayName}</h1>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-2">
              <div>
                <p className="text-xs text-sky-200/85">Wallet Balance</p>
                <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">
                  ₹{account.walletBalance.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-sky-200/85">Available Rewards</p>
                <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5 text-sky-200">
                  ₹{account.rewardBalance.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-sky-200/85">Total Earnings</p>
                <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">
                  ₹{account.totalEarnings.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="btn-pink-gradient px-4 py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              Deposit via UPI
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              Redeem Rewards
            </button>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap transition-colors"
            >
              <Database className="w-4 h-4" />
              Sell Dataset
            </button>
            <button
              type="button"
              onClick={handleDailyBonus}
              disabled={checkedInToday}
              className="px-4 py-3 rounded-xl bg-sky-200 text-sky-950 hover:bg-sky-100 disabled:opacity-60 text-xs font-bold inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap transition-colors"
            >
              <Flame className="w-4 h-4" />
              {checkedInToday ? `Streak: ${account.streakDays}d` : 'Claim Daily Bonus'}
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Quick Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('membership')}
          className="glass-card rounded-2xl p-4 text-left hover:border-sky-300 transition-all"
        >
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <Crown className="w-5 h-5" />
            <span className="text-xs font-semibold text-slate-500">Tier</span>
          </div>
          <p className="text-base font-bold text-slate-900 capitalize">{account.membershipTier} Plan</p>
          <p className="text-xs text-slate-500 mt-0.5">Upgrade perks & analytics</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rewards')}
          className="glass-card rounded-2xl p-4 text-left hover:border-sky-300 transition-all"
        >
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <Sparkles className="w-5 h-5" />
            <span className="text-xs font-semibold text-slate-500">Streak</span>
          </div>
          <p className="text-base font-bold text-slate-900 tabular-nums">{account.streakDays} Days</p>
          <p className="text-xs text-slate-500 mt-0.5">Daily check-in & Spin</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="glass-card rounded-2xl p-4 text-left hover:border-sky-300 transition-all"
        >
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <Database className="w-5 h-5" />
            <span className="text-xs font-semibold text-slate-500">Market</span>
          </div>
          <p className="text-base font-bold text-slate-900 tabular-nums">{listings.length} Open</p>
          <p className="text-xs text-slate-500 mt-0.5">Consent-verified datasets</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="glass-card rounded-2xl p-4 text-left hover:border-sky-300 transition-all"
        >
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <Gift className="w-5 h-5" />
            <span className="text-xs font-semibold text-slate-500">Redeem</span>
          </div>
          <p className="text-base font-bold text-slate-900">Instant Codes</p>
          <p className="text-xs text-slate-500 mt-0.5">GPlay, FF Diamonds, BGMI UC</p>
        </button>
      </section>

      {/* Data Sell Rate (2 GB = ₹35) & VIP Bonus Analysis */}
      <DataSellAnalysisCard
        onNavigateMembership={() => onNavigate('membership')}
        onSelectVolumePresetGb={() => onNavigate('marketplace')}
      />

      {/* 2-Column Split: Marketplace Preview + Recent Transactions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Data Selling Marketplace */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Data Selling Marketplace</h2>
              <p className="text-xs text-slate-500">Voluntary anonymized datasets with explicit consent</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 whitespace-nowrap"
            >
              View All →
            </button>
          </div>

          {listings.length === 0 ? (
            <div className="rounded-2xl bg-sky-50/50 border border-sky-100 p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">No active dataset listings published yet</p>
              <p className="text-xs text-slate-500">
                Admins can publish buyer dataset listings in the Admin Panel, or switch to Demo Sandbox to test submissions.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sky-100/80">
              {listings.slice(0, 4).map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.category} · {item.buyerOrg} · {item.minTier.toUpperCase()}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-sky-600 tabular-nums">₹{item.payoutInr}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate('marketplace')}
                      className="text-xs font-semibold text-slate-700 hover:text-sky-600"
                    >
                      Submit →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Transactions</h2>
              <p className="text-xs text-slate-500">Wallet & reward ledger activity</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 whitespace-nowrap"
            >
              Ledger →
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="rounded-2xl bg-sky-50/50 border border-sky-100 p-6 text-center space-y-2">
              <Wallet className="w-6 h-6 text-sky-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">No transactions yet</p>
              <p className="text-xs text-slate-500">Claim your daily check-in or deposit via UPI to start.</p>
            </div>
          ) : (
            <div className="divide-y divide-sky-100/80">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        tx.direction === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {tx.direction === 'credit' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{tx.description}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDate(tx.createdAt)} · {tx.status}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-extrabold tabular-nums shrink-0 ${
                      tx.direction === 'credit' ? 'text-emerald-600' : 'text-slate-900'
                    }`}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}₹{tx.amountInr.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
