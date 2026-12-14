import React, { useMemo, useState } from 'react';
import { BarChart3, Check, Crown, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DATA_SELL_RATE_PER_2GB } from '../data/catalog';
import { MembershipPlan } from '../types';

export const MembershipView: React.FC = () => {
  const { account, plans, submissions, transactions, upgradeMembership, showNotice } = useApp();
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);

  const analytics = useMemo(() => {
    const approvedSubs = submissions.filter((s) => s.status === 'paid' || s.status === 'approved').length;
    const approvalRate = submissions.length > 0 ? Math.round((approvedSubs / submissions.length) * 100) : 0;

    const categoryTotals: Record<string, number> = {
      Datasets: 0,
      Surveys: 0,
      'Check-ins & Spins': 0,
      Referrals: 0,
    };

    for (const tx of transactions) {
      if (tx.direction !== 'credit' || tx.status !== 'completed') continue;
      if (tx.type === 'dataset_payout') categoryTotals.Datasets += tx.amountInr;
      else if (tx.type === 'survey_reward') categoryTotals.Surveys += tx.amountInr;
      else if (tx.type === 'daily_checkin' || tx.type === 'spin_reward') categoryTotals['Check-ins & Spins'] += tx.amountInr;
      else if (tx.type === 'referral_bonus') categoryTotals.Referrals += tx.amountInr;
    }

    const maxCat = Math.max(1, ...Object.values(categoryTotals));
    return { approvalRate, categoryTotals, maxCat };
  }, [submissions, transactions]);

  if (!account) return null;

  const handleUpgrade = async (plan: MembershipPlan) => {
    setBusyPlanId(plan.id);
    try {
      await upgradeMembership(plan);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Upgrade failed.');
    } finally {
      setBusyPlanId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Crown className="w-5 h-5 text-sky-500" />
            Premium Membership Plans
          </h2>
          <p className="text-xs text-slate-600">
            Transparent pricing, lower withdrawal fees, higher reward multipliers, and exclusive VIP datasets.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-500">Current Tier</p>
          <p className="text-base font-extrabold text-sky-600 uppercase">{account.membershipTier} VIP</p>
        </div>
      </div>

      {/* 4 Membership Tiers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {plans.map((plan) => {
          const isCurrent = account.membershipTier === plan.id;
          const isFeatured = plan.id === 'diamond';
          return (
            <div
              key={plan.id}
              className={`rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                isFeatured
                  ? 'bg-gradient-to-br from-[#0C4A6E] to-[#1D4ED8] text-white shadow-xl shadow-sky-900/20'
                  : 'glass-card text-slate-900'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-extrabold ${isFeatured ? 'text-sky-200' : 'text-sky-600'}`}>
                    {plan.name}
                  </span>
                  <span className={`text-xs font-bold ${isFeatured ? 'text-sky-200/85' : 'text-slate-500'}`}>
                    {plan.rewardMultiplier}x Boost
                  </span>
                </div>

                <p className={`text-xs ${isFeatured ? 'text-sky-100/85' : 'text-slate-600'}`}>{plan.audience}</p>

                <div className="pt-1">
                  <span className="text-3xl font-extrabold tabular-nums">
                    {plan.monthlyPriceInr === 0 ? 'Free' : `₹${plan.monthlyPriceInr}`}
                  </span>
                  {plan.monthlyPriceInr > 0 && (
                    <span className={`text-xs ml-1 ${isFeatured ? 'text-sky-200' : 'text-slate-500'}`}>/ month</span>
                  )}
                </div>

                <div
                  className={`rounded-2xl p-3 text-xs space-y-0.5 ${
                    isFeatured
                      ? 'bg-white/10 border border-white/15'
                      : 'bg-sky-50/70 border border-sky-100'
                  }`}
                >
                  <p className={isFeatured ? 'text-sky-200' : 'text-slate-600'}>2 GB Data Sell Payout</p>
                  <p className="text-sm font-extrabold tabular-nums">
                    ₹{(DATA_SELL_RATE_PER_2GB * plan.rewardMultiplier).toFixed(2)}{' '}
                    <span className={`text-[11px] font-semibold ${isFeatured ? 'text-sky-200' : 'text-sky-600'}`}>
                      (+₹{(DATA_SELL_RATE_PER_2GB * (plan.rewardMultiplier - 1)).toFixed(2)} VIP add)
                    </span>
                  </p>
                </div>

                <ul className="space-y-2 pt-2">
                  {plan.benefits.map((b) => (
                    <li key={b} className="text-xs flex items-start gap-2 leading-relaxed">
                      <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isFeatured ? 'text-sky-300' : 'text-sky-500'}`} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || plan.monthlyPriceInr === 0 || busyPlanId === plan.id}
                onClick={() => handleUpgrade(plan)}
                className={`w-full py-3 px-4 rounded-xl text-xs font-bold min-h-[44px] inline-flex items-center justify-center gap-1.5 ${
                  isCurrent
                    ? isFeatured
                      ? 'bg-white/20 text-white'
                      : 'bg-sky-50 text-sky-700 border border-sky-200'
                    : 'btn-pink-gradient disabled:opacity-50'
                }`}
              >
                {isCurrent ? (
                  'Active Plan'
                ) : plan.monthlyPriceInr === 0 ? (
                  'Base Tier'
                ) : busyPlanId === plan.id ? (
                  'Activating...'
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Activate ({`₹${plan.monthlyPriceInr}`})
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Advanced Analytics */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-sky-500" />
              Contributor Earnings Analytics
            </h3>
            <p className="text-xs text-slate-500">Computed directly from your verified ledger entries</p>
          </div>
          <span className="text-xs font-bold text-slate-700 tabular-nums">
            Dataset Approval Rate: {analytics.approvalRate}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(analytics.categoryTotals).map(([label, val]) => {
            const pct = Math.round((val / analytics.maxCat) * 100);
            return (
              <div key={label} className="rounded-2xl bg-white border border-sky-100 p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-600">{label}</span>
                  <span className="font-extrabold text-slate-900 tabular-nums">₹{val.toFixed(2)}</span>
                </div>
                <div className="h-2 rounded-full bg-sky-50 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all"
                    style={{ width: `${val > 0 ? Math.max(8, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
