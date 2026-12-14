import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Database,
  Download,
  FileCheck2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { MembershipTier } from '../types';

type AdminTab = 'queues' | 'catalog' | 'users' | 'consents';

export const AdminPanelView: React.FC = () => {
  const {
    isAdmin,
    adminUsers,
    adminDeposits,
    adminWithdrawals,
    adminSubmissions,
    adminSurveySubmissions,
    adminConsents,
    adminSeedStarterCatalog,
    adminReviewDeposit,
    adminReviewWithdrawal,
    adminReviewSubmission,
    adminReviewSurveySubmission,
    adminToggleUserSuspend,
    adminGrantAdmin,
    adminSaveListing,
    adminSaveSurvey,
    showNotice,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('queues');
  const [busyId, setBusyId] = useState<string | null>(null);

  // New Listing Form
  const [listTitle, setListTitle] = useState('');
  const [listCat, setListCat] = useState('Mobile Usage');
  const [listBuyer, setListBuyer] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [listReq, setListReq] = useState('');
  const [listPayout, setListPayout] = useState('200');
  const [listTier, setListTier] = useState<MembershipTier>('free');

  // New Survey Form
  const [srvTitle, setSrvTitle] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvReward, setSrvReward] = useState('50');
  const [srvPrompt, setSrvPrompt] = useState('');
  const [srvOptions, setSrvOptions] = useState('Option A, Option B, Option C');

  // Fraud detection signals
  const fraudSignals = useMemo(() => {
    const utrCounts: Record<string, number> = {};
    for (const d of adminDeposits) {
      utrCounts[d.utrRef] = (utrCounts[d.utrRef] || 0) + 1;
    }
    const duplicateUtrs = Object.entries(utrCounts)
      .filter(([, count]) => count > 1)
      .map(([utr]) => utr);

    const highWithdrawals = adminWithdrawals.filter((w) => w.status === 'pending' && w.grossAmountInr >= 5000);
    return { duplicateUtrs, highWithdrawals };
  }, [adminDeposits, adminWithdrawals]);

  if (!isAdmin) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-xs text-slate-600">
          This workspace is restricted to verified administrators defined in Firestore security rules.
        </p>
      </div>
    );
  }

  const pendingDeposits = adminDeposits.filter((d) => d.status === 'pending');
  const pendingWithdrawals = adminWithdrawals.filter((w) => w.status === 'pending');
  const pendingSubmissions = adminSubmissions.filter((s) => s.status === 'pending');
  const pendingSurveys = adminSurveySubmissions.filter((s) => s.status === 'pending');

  const totalPlatformLiability = adminUsers.reduce((acc, u) => acc + u.walletBalance + u.rewardBalance, 0);

  const exportCsvReport = () => {
    const header = 'uid,displayName,email,tier,walletBalance,rewardBalance,totalEarnings,suspended\n';
    const rows = adminUsers
      .map(
        (u) =>
          `"${u.uid}","${u.displayName.replace(/"/g, '')}","${u.email}","${u.membershipTier}",${u.walletBalance},${u.rewardBalance},${u.totalEarnings},${u.isSuspended}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `datasellpro_users_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('info', 'Exported CSV platform report.');
  };

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('new_listing');
    try {
      await adminSaveListing({
        id: `ds_${Date.now()}`,
        title: listTitle.trim(),
        category: listCat.trim(),
        buyerOrg: listBuyer.trim(),
        description: listDesc.trim(),
        requirements: listReq.trim(),
        payoutInr: Number(listPayout) || 100,
        minTier: listTier,
        isActive: true,
      });
      setListTitle('');
      setListBuyer('');
      setListDesc('');
      setListReq('');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to publish listing.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('new_survey');
    try {
      const opts = srvOptions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await adminSaveSurvey({
        id: `srv_${Date.now()}`,
        title: srvTitle.trim(),
        description: srvDesc.trim(),
        type: 'paid',
        minTier: 'free',
        rewardInr: Number(srvReward) || 25,
        estimatedMinutes: 2,
        questions: [
          {
            id: 'q1',
            prompt: srvPrompt.trim(),
            options: opts.length >= 2 ? opts : ['Yes', 'No'],
          },
        ],
        isActive: true,
      });
      setSrvTitle('');
      setSrvDesc('');
      setSrvPrompt('');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to publish survey.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Top Actions */}
      <div className="glass-card rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-600" />
            Admin Governance & Fraud Console
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Approve deposits, audit dataset consents, settle payouts, and monitor anomalies.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busyId === 'seed'}
            onClick={async () => {
              setBusyId('seed');
              try {
                await adminSeedStarterCatalog();
              } finally {
                setBusyId(null);
              }
            }}
            className="btn-pink-gradient px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[42px]"
          >
            <Sparkles className="w-4 h-4" />
            {busyId === 'seed' ? 'Publishing...' : 'Publish Starter Catalog'}
          </button>
          <button
            type="button"
            onClick={exportCsvReport}
            className="px-4 py-2.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-slate-700 hover:bg-sky-50 inline-flex items-center gap-1.5 min-h-[42px]"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-500">Registered Users</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">{adminUsers.length}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-500">Pending Approvals</p>
          <p className="text-2xl font-extrabold text-sky-600 tabular-nums mt-1">
            {pendingDeposits.length + pendingWithdrawals.length + pendingSubmissions.length + pendingSurveys.length}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-500">Wallet Liability</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₹{totalPlatformLiability.toFixed(2)}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-500">Fraud Alerts</p>
          <p className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
            {fraudSignals.duplicateUtrs.length + fraudSignals.highWithdrawals.length}
          </p>
        </div>
      </div>

      {/* Fraud Alert Strip */}
      {(fraudSignals.duplicateUtrs.length > 0 || fraudSignals.highWithdrawals.length > 0) && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Automated Fraud Protection Signals</p>
            {fraudSignals.duplicateUtrs.length > 0 && (
              <p>Duplicate UTR references detected: {fraudSignals.duplicateUtrs.join(', ')}</p>
            )}
            {fraudSignals.highWithdrawals.length > 0 && (
              <p>{fraudSignals.highWithdrawals.length} high-value withdrawal(s) ≥ ₹5,000 require manual verification.</p>
            )}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-sky-50/85 rounded-2xl overflow-x-auto">
        {[
          { id: 'queues' as const, label: 'Approval Queues', icon: Wallet },
          { id: 'catalog' as const, label: 'Create Listings & Surveys', icon: Database },
          { id: 'users' as const, label: 'Users & Roles', icon: Users },
          { id: 'consents' as const, label: 'Consent Audit Log', icon: FileCheck2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 min-h-[42px] whitespace-nowrap ${
                tab === item.id ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: APPROVAL QUEUES */}
      {tab === 'queues' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* UPI Deposits */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">UPI Deposits ({pendingDeposits.length} Pending)</h3>
            {pendingDeposits.length === 0 ? (
              <p className="text-xs text-slate-500">No pending UPI deposit verifications.</p>
            ) : (
              <div className="divide-y divide-sky-100">
                {pendingDeposits.map((dep) => (
                  <div key={dep.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">₹{dep.amountInr}</p>
                      <p className="text-xs text-slate-500 font-mono">UTR: {dep.utrRef}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === dep.id}
                        onClick={async () => {
                          setBusyId(dep.id);
                          try {
                            await adminReviewDeposit(dep, true);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 min-h-[38px]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dep.id}
                        onClick={async () => {
                          setBusyId(dep.id);
                          try {
                            await adminReviewDeposit(dep, false);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold inline-flex items-center gap-1 min-h-[38px]"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Withdrawals */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Withdrawals ({pendingWithdrawals.length} Pending)</h3>
            {pendingWithdrawals.length === 0 ? (
              <p className="text-xs text-slate-500">No pending withdrawal requests.</p>
            ) : (
              <div className="divide-y divide-sky-100">
                {pendingWithdrawals.map((wd) => (
                  <div key={wd.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        Net ₹{wd.netAmountInr} (Gross ₹{wd.grossAmountInr})
                      </p>
                      <p className="text-xs text-slate-500">{wd.destinationLabel}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === wd.id}
                        onClick={async () => {
                          setBusyId(wd.id);
                          try {
                            await adminReviewWithdrawal(wd, true);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold min-h-[38px]"
                      >
                        Settle
                      </button>
                      <button
                        type="button"
                        disabled={busyId === wd.id}
                        onClick={async () => {
                          setBusyId(wd.id);
                          try {
                            await adminReviewWithdrawal(wd, false);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold min-h-[38px]"
                      >
                        Refund
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dataset Submissions */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Dataset Submissions ({pendingSubmissions.length} Pending)
            </h3>
            {pendingSubmissions.length === 0 ? (
              <p className="text-xs text-slate-500">No pending dataset submissions.</p>
            ) : (
              <div className="divide-y divide-sky-100">
                {pendingSubmissions.map((sub) => (
                  <div key={sub.id} className="py-3 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold text-slate-900">{sub.listingTitle}</p>
                      <span className="text-xs font-extrabold text-sky-600 tabular-nums">₹{sub.payoutInr}</span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{sub.summary}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === sub.id}
                        onClick={async () => {
                          setBusyId(sub.id);
                          try {
                            await adminReviewSubmission(sub, 'paid');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold min-h-[36px]"
                      >
                        Approve & Pay
                      </button>
                      <button
                        type="button"
                        disabled={busyId === sub.id}
                        onClick={async () => {
                          setBusyId(sub.id);
                          try {
                            await adminReviewSubmission(sub, 'rejected');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold min-h-[36px]"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Survey Submissions */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Survey Completions ({pendingSurveys.length} Pending)
            </h3>
            {pendingSurveys.length === 0 ? (
              <p className="text-xs text-slate-500">No pending survey rewards.</p>
            ) : (
              <div className="divide-y divide-sky-100">
                {pendingSurveys.map((srv) => (
                  <div key={srv.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{srv.surveyTitle}</p>
                      <p className="text-[11px] text-slate-500">Reward: ₹{srv.rewardInr}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === srv.id}
                        onClick={async () => {
                          setBusyId(srv.id);
                          try {
                            await adminReviewSurveySubmission(srv, true);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold min-h-[36px]"
                      >
                        Pay
                      </button>
                      <button
                        type="button"
                        disabled={busyId === srv.id}
                        onClick={async () => {
                          setBusyId(srv.id);
                          try {
                            await adminReviewSurveySubmission(srv, false);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold min-h-[36px]"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CREATE LISTINGS & SURVEYS */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handlePublishListing} className="glass-card rounded-3xl p-6 space-y-3.5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-500" />
              Publish Dataset Listing
            </h3>
            <input
              type="text"
              required
              minLength={3}
              value={listTitle}
              onChange={(e) => setListTitle(e.target.value)}
              placeholder="Dataset listing title"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={listCat}
                onChange={(e) => setListCat(e.target.value)}
                placeholder="Category"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
              />
              <input
                type="text"
                required
                value={listBuyer}
                onChange={(e) => setListBuyer(e.target.value)}
                placeholder="Buyer organization"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
              />
            </div>
            <textarea
              required
              minLength={10}
              rows={2}
              value={listDesc}
              onChange={(e) => setListDesc(e.target.value)}
              placeholder="Description"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <input
              type="text"
              required
              minLength={5}
              value={listReq}
              onChange={(e) => setListReq(e.target.value)}
              placeholder="Anonymization & format requirements"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1}
                required
                value={listPayout}
                onChange={(e) => setListPayout(e.target.value)}
                placeholder="Payout INR"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
              />
              <select
                value={listTier}
                onChange={(e) => setListTier(e.target.value as MembershipTier)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
              >
                <option value="free">Free Tier+</option>
                <option value="silver">Silver Tier+</option>
                <option value="gold">Gold Tier+</option>
                <option value="diamond">Diamond Tier</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={busyId === 'new_listing'}
              className="btn-pink-gradient w-full py-3 rounded-xl text-xs font-bold min-h-[44px]"
            >
              Publish Dataset Listing
            </button>
          </form>

          <form onSubmit={handlePublishSurvey} className="glass-card rounded-3xl p-6 space-y-3.5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-500" />
              Publish Paid Survey
            </h3>
            <input
              type="text"
              required
              minLength={3}
              value={srvTitle}
              onChange={(e) => setSrvTitle(e.target.value)}
              placeholder="Survey title"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <input
              type="text"
              required
              minLength={5}
              value={srvDesc}
              onChange={(e) => setSrvDesc(e.target.value)}
              placeholder="Short description"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <input
              type="number"
              min={0}
              required
              value={srvReward}
              onChange={(e) => setSrvReward(e.target.value)}
              placeholder="Reward (INR)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <input
              type="text"
              required
              value={srvPrompt}
              onChange={(e) => setSrvPrompt(e.target.value)}
              placeholder="Survey question prompt"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <input
              type="text"
              required
              value={srvOptions}
              onChange={(e) => setSrvOptions(e.target.value)}
              placeholder="Comma-separated answer options"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-sm"
            />
            <button
              type="submit"
              disabled={busyId === 'new_survey'}
              className="btn-pink-gradient w-full py-3 rounded-xl text-xs font-bold min-h-[44px]"
            >
              Publish Survey
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: USERS */}
      {tab === 'users' && (
        <div className="glass-card rounded-3xl p-6 space-y-4 overflow-x-auto">
          <h3 className="text-base font-bold text-slate-900">User Directory & Role Management</h3>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sky-100 text-slate-500">
                <th className="py-2.5 pr-4">User</th>
                <th className="py-2.5 pr-4">Tier</th>
                <th className="py-2.5 pr-4 text-right">Wallet</th>
                <th className="py-2.5 pr-4 text-right">Rewards</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {adminUsers.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900">{u.displayName}</p>
                    <p className="text-[11px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4 uppercase font-semibold">{u.membershipTier}</td>
                  <td className="py-3 pr-4 text-right font-bold tabular-nums">₹{u.walletBalance.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right font-bold tabular-nums text-sky-600">
                    ₹{u.rewardBalance.toFixed(2)}
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => adminToggleUserSuspend(u)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                        u.isSuspended ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {u.isSuspended ? 'Reactivate' : 'Suspend'}
                    </button>
                    <button
                      type="button"
                      onClick={() => adminGrantAdmin(u)}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-[11px] font-bold"
                    >
                      Make Admin
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: CONSENT AUDIT LOG */}
      {tab === 'consents' && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Immutable Consent Audit Trail</h3>
          {adminConsents.length === 0 ? (
            <p className="text-xs text-slate-500">No consent records logged yet.</p>
          ) : (
            <div className="divide-y divide-sky-100">
              {adminConsents.map((c) => (
                <div key={c.id} className="py-3 space-y-1">
                  <p className="text-xs font-bold text-slate-900">
                    Consent #{c.id} · User {c.userId.slice(0, 8)} · Listing {c.listingId}
                  </p>
                  <p className="text-xs text-slate-600">{c.consentText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
