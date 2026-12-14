import React, { useMemo, useState } from 'react';
import { Crown, Database, HardDrive, TrendingUp } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DATA_SELL_RATE_PER_2GB, DATA_SELL_RATE_PER_GB } from '../data/catalog';

interface DataSellAnalysisCardProps {
  onNavigateMembership?: () => void;
  onSelectVolumePresetGb?: (gb: number) => void;
}

const GB_PRESETS = [1, 2, 5, 10, 25];

export const DataSellAnalysisCard: React.FC<DataSellAnalysisCardProps> = ({
  onNavigateMembership,
  onSelectVolumePresetGb,
}) => {
  const { account, plans, submissions } = useApp();
  const [selectedGb, setSelectedGb] = useState<number>(2);

  const analysis = useMemo(() => {
    let approvedMb = 0;
    let pendingMb = 0;
    let approvedEarnings = 0;

    for (const sub of submissions) {
      // recordCount stores MB when >= 100 or estimated MB equivalent
      const mb = Math.max(1, sub.recordCount);
      if (sub.status === 'paid' || sub.status === 'approved') {
        approvedMb += mb;
        approvedEarnings += sub.payoutInr;
      } else if (sub.status === 'pending') {
        pendingMb += mb;
      }
    }

    return {
      approvedGb: approvedMb / 1024,
      pendingGb: pendingMb / 1024,
      approvedEarnings,
      submissionCount: submissions.length,
    };
  }, [submissions]);

  if (!account) return null;

  const activePlan = plans.find((p) => p.id === account.membershipTier) || plans[0];
  const multiplier = activePlan?.rewardMultiplier || 1;
  const baseValue = Math.round(selectedGb * DATA_SELL_RATE_PER_GB * 100) / 100;
  const vipAdded = Math.round(baseValue * (multiplier - 1) * 100) / 100;
  const totalWithVip = Math.round((baseValue + vipAdded) * 100) / 100;

  return (
    <section className="glass-card rounded-3xl p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-sky-500" />
            Data Sell Rate & VIP Volume Analysis
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Standard rate: <span className="font-bold text-slate-900">2 GB = ₹{DATA_SELL_RATE_PER_2GB}</span> (₹{DATA_SELL_RATE_PER_GB.toFixed(2)}/GB) plus your VIP level bonus multiplier.
          </p>
        </div>
        <span className="text-xs font-bold text-sky-600 uppercase whitespace-nowrap">
          Active: {activePlan?.name} ({multiplier}x)
        </span>
      </div>

      {/* Real Account Data Sold Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-sky-100 p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-sky-500" />
            Approved Data Sold
          </p>
          <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {analysis.approvedGb.toFixed(2)} GB
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">From verified submissions</p>
        </div>

        <div className="rounded-2xl bg-white border border-sky-100 p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-sky-500" />
            Pending Review
          </p>
          <p className="text-xl font-extrabold text-amber-600 tabular-nums mt-1">
            {analysis.pendingGb.toFixed(2)} GB
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{analysis.submissionCount} total submissions</p>
        </div>

        <div className="rounded-2xl bg-white border border-sky-100 p-4">
          <p className="text-xs text-slate-500">Approved Data Payout</p>
          <p className="text-xl font-extrabold text-emerald-600 tabular-nums mt-1">
            ₹{analysis.approvedEarnings.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Credited to wallet</p>
        </div>

        <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4">
          <p className="text-xs text-sky-900 font-semibold flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5 text-sky-600" />
            2 GB Rate (Your Tier)
          </p>
          <p className="text-xl font-extrabold text-sky-700 tabular-nums mt-1">
            ₹{(DATA_SELL_RATE_PER_2GB * multiplier).toFixed(2)}
          </p>
          <p className="text-[11px] text-sky-700/80 mt-0.5">
            ₹{DATA_SELL_RATE_PER_2GB} base + ₹{((DATA_SELL_RATE_PER_2GB * (multiplier - 1))).toFixed(2)} VIP add
          </p>
        </div>
      </div>

      {/* Interactive Volume Estimator + VIP Levels Add Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Interactive GB Selector */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-sky-100 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="gb-slider" className="text-xs font-bold text-slate-800">
                Select Data Volume to Sell
              </label>
              <span className="text-sm font-extrabold text-sky-600 tabular-nums">{selectedGb} GB</span>
            </div>

            <input
              id="gb-slider"
              type="range"
              min={1}
              max={50}
              step={1}
              value={selectedGb}
              onChange={(e) => setSelectedGb(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />

            <div className="flex flex-wrap gap-1.5">
              {GB_PRESETS.map((gb) => (
                <button
                  key={gb}
                  type="button"
                  onClick={() => setSelectedGb(gb)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold min-h-[36px] tabular-nums transition-all ${
                    selectedGb === gb
                      ? 'bg-sky-500 text-white'
                      : 'bg-sky-50 text-slate-700 hover:bg-sky-100'
                  }`}
                >
                  {gb} GB
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-sky-50/70 border border-sky-100 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Base Payout ({selectedGb} GB @ ₹35/2GB)</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{baseValue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">VIP Level Add ({activePlan?.name} {multiplier}x)</span>
              <span className="font-bold text-sky-600 tabular-nums">+₹{vipAdded.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-sky-200/70">
              <span className="font-bold text-slate-900">Total Estimated Payout</span>
              <span className="text-base font-extrabold text-emerald-700 tabular-nums">₹{totalWithVip.toFixed(2)}</span>
            </div>
          </div>

          {onSelectVolumePresetGb && (
            <button
              type="button"
              onClick={() => onSelectVolumePresetGb(selectedGb)}
              className="btn-pink-gradient w-full py-3 px-4 rounded-xl text-xs font-bold min-h-[44px]"
            >
              Sell {selectedGb} GB Data Package Now (₹{totalWithVip.toFixed(2)})
            </button>
          )}
        </div>

        {/* Right: VIP Levels Add Comparison */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-sky-100 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">How VIP Levels Add Earnings ({selectedGb} GB)</h3>
              <p className="text-[11px] text-slate-500">Compare extra bonus added on top of the ₹35 per 2 GB base rate</p>
            </div>
            {onNavigateMembership && (
              <button
                type="button"
                onClick={onNavigateMembership}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 whitespace-nowrap"
              >
                Upgrade VIP →
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sky-100 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">VIP Level</th>
                  <th className="py-2 pr-3 font-semibold text-right">Multiplier</th>
                  <th className="py-2 pr-3 font-semibold text-right">Base ({selectedGb} GB)</th>
                  <th className="py-2 pr-3 font-semibold text-right">VIP Add-On</th>
                  <th className="py-2 font-semibold text-right">Total Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50">
                {plans.map((plan) => {
                  const isCurrent = plan.id === account.membershipTier;
                  const planVipAdd = Math.round(baseValue * (plan.rewardMultiplier - 1) * 100) / 100;
                  const planTotal = Math.round((baseValue + planVipAdd) * 100) / 100;
                  return (
                    <tr key={plan.id} className={isCurrent ? 'bg-sky-50/70' : ''}>
                      <td className="py-3 pr-3 font-bold text-slate-900">
                        {plan.name}
                        {isCurrent && <span className="ml-1.5 text-[11px] text-sky-600">(Active)</span>}
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold text-slate-700 tabular-nums">
                        {plan.rewardMultiplier}x
                      </td>
                      <td className="py-3 pr-3 text-right text-slate-600 tabular-nums">₹{baseValue.toFixed(2)}</td>
                      <td className="py-3 pr-3 text-right font-bold text-sky-600 tabular-nums">
                        +₹{planVipAdd.toFixed(2)}
                      </td>
                      <td className="py-3 text-right font-extrabold text-slate-900 tabular-nums">
                        ₹{planTotal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
