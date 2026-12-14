import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Gamepad2,
  Gift,
  History,
  Lock,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { REDEEM_CATALOG } from '../data/catalog';
import { RedeemCatalogItem, RedemptionCategory, RedemptionOrder } from '../types';

type WalletTab = 'redeem' | 'deposit' | 'withdraw' | 'history';

const CATEGORY_TABS: { id: 'all' | RedemptionCategory; label: string }[] = [
  { id: 'all', label: 'All Rewards' },
  { id: 'google_gift_card', label: 'Google Gift Card' },
  { id: 'free_fire_diamonds', label: 'Free Fire Diamonds' },
  { id: 'bgmi_uc', label: 'BGMI UC' },
  { id: 'weekly_membership', label: 'Weekly Membership' },
  { id: 'monthly_membership', label: 'Monthly Membership' },
];

interface GatewaySession {
  gatewaySessionId: string;
  amountInr: number;
  merchantLabel: string;
  upiIdMasked: string;
  qrImageUrl: string;
  hasDeepLink: boolean;
  upiRedirectUrl: string | null;
}

interface WalletViewProps {
  onNavigateMembership?: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({ onNavigateMembership }) => {
  const {
    account,
    mode,
    plans,
    deposits,
    withdrawals,
    redemptions,
    transactions,
    createDepositRequest,
    createWithdrawalRequest,
    redeemCatalogItem,
    upgradeMembership,
    showNotice,
  } = useApp();

  const [activeTab, setActiveTab] = useState<WalletTab>('redeem');
  const [catFilter, setCatFilter] = useState<'all' | RedemptionCategory>('all');

  // Redeem modal state
  const [selectedItem, setSelectedItem] = useState<RedeemCatalogItem | null>(null);
  const [targetId, setTargetId] = useState('');
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [latestOrder, setLatestOrder] = useState<RedemptionOrder | null>(null);

  // Deposit state (UPI redirect & hidden UPI ID)
  const [depositAmount, setDepositAmount] = useState('250');
  const [gatewaySession, setGatewaySession] = useState<GatewaySession | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [depositBusy, setDepositBusy] = useState(false);

  // Withdraw state
  const [withdrawAmount, setWithdrawAmount] = useState('150');
  const [withdrawDest, setWithdrawDest] = useState('');
  const [withdrawBusy, setWithdrawBusy] = useState(false);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === account?.membershipTier) || plans[0],
    [account?.membershipTier, plans],
  );

  if (!account) return null;

  const totalSpendable = account.walletBalance + account.rewardBalance;
  const filteredCatalog =
    catFilter === 'all' ? REDEEM_CATALOG : REDEEM_CATALOG.filter((i) => i.category === catFilter);

  const grossWd = Number(withdrawAmount) || 0;
  const feePct = activePlan?.withdrawalFeePct ?? 5;
  const feeAmount = Math.round(((grossWd * feePct) / 100) * 100) / 100;
  const netWd = Math.max(0, Math.round((grossWd - feeAmount) * 100) / 100);

  const handleStartUpiCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(depositAmount);
    if (!Number.isFinite(amt) || amt < 10 || amt > 100000) {
      showNotice('error', 'Deposit amount must be between ₹10 and ₹100,000.');
      return;
    }
    setDepositBusy(true);
    try {
      const resp = await fetch('/api/payments/upi-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountInr: amt, userId: account.uid }),
      });
      const data = (await resp.json()) as GatewaySession & { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Could not initialize payment session.');
      setGatewaySession(data);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Payment session failed.');
    } finally {
      setDepositBusy(false);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gatewaySession) return;
    setDepositBusy(true);
    try {
      await createDepositRequest(gatewaySession.amountInr, utrInput, gatewaySession.gatewaySessionId);
      setUtrInput('');
      setGatewaySession(null);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to submit deposit.');
    } finally {
      setDepositBusy(false);
    }
  };

  const handleRedeemConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setRedeemBusy(true);
    try {
      const order = await redeemCatalogItem(selectedItem, targetId);
      setLatestOrder(order);
      setSelectedItem(null);
      setTargetId('');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Redemption failed.');
    } finally {
      setRedeemBusy(false);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawBusy(true);
    try {
      await createWithdrawalRequest(grossWd, withdrawDest);
      setWithdrawDest('');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Withdrawal failed.');
    } finally {
      setWithdrawBusy(false);
    }
  };

  const copyCode = (text: string) => {
    void navigator.clipboard?.writeText(text);
    showNotice('info', 'Copied code to clipboard.');
  };

  return (
    <div className="space-y-6">
      {/* Wallet Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-500">Main Wallet Balance</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₹{account.walletBalance.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Deposits & approved dataset payouts</p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-500">Reward Balance</p>
          <p className="text-2xl font-extrabold text-sky-600 tabular-nums mt-1">
            ₹{account.rewardBalance.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Usable in Instant Redeem Store</p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Redeemable</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₹{totalSpendable.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'demo' ? 'Demo Sandbox Funds' : 'Live Verified Funds'}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-sky-50/85 rounded-2xl overflow-x-auto">
        {[
          { id: 'redeem' as const, label: 'Instant Redeem Store', icon: Gift },
          { id: 'deposit' as const, label: 'UPI Deposit', icon: QrCode },
          { id: 'withdraw' as const, label: 'Withdraw', icon: Wallet },
          { id: 'history' as const, label: 'Ledger & Orders', icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all min-h-[44px] whitespace-nowrap ${
                activeTab === t.id ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Latest Instant Delivery Banner */}
      {latestOrder && (
        <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Instant Delivery Fulfilled
            </p>
            <h3 className="text-base font-bold text-slate-900">{latestOrder.itemName}</h3>
            <p className="text-xs text-slate-600">
              Target: <span className="font-semibold">{latestOrder.targetAccountId}</span> · Voucher / Receipt Code:{' '}
              <span className="font-mono font-bold text-slate-900">{latestOrder.deliveryCode}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyCode(latestOrder.deliveryCode)}
              className="px-4 py-2.5 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Code
            </button>
            <button
              type="button"
              onClick={() => setLatestOrder(null)}
              className="px-3 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: INSTANT REDEEM STORE */}
      {activeTab === 'redeem' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all min-h-[40px] whitespace-nowrap ${
                  catFilter === cat.id
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-white border border-sky-100 text-slate-700 hover:border-sky-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCatalog.map((item) => {
              const affordable = totalSpendable >= item.costInr;
              return (
                <div key={item.id} className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-600">{item.badgeText}</span>
                      <span className="text-xs text-slate-500">Instant Delivery</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.name}</h3>
                    <p className="text-xs text-slate-600">{item.subtitle}</p>
                  </div>

                  <div className="pt-3 border-t border-sky-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500">Redeem Cost</p>
                      <p className="text-lg font-extrabold text-slate-900 tabular-nums">₹{item.costInr}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setTargetId('');
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] whitespace-nowrap inline-flex items-center gap-1.5 ${
                        affordable
                          ? 'btn-pink-gradient'
                          : 'bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100'
                      }`}
                    >
                      <Gamepad2 className="w-4 h-4" />
                      {affordable ? 'Redeem Now' : 'Select'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Redemption Delivery Tracker */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Instant Redemption Delivery Tracker</h3>
            {redemptions.length === 0 ? (
              <p className="text-xs text-slate-500">No gift cards or game top-ups redeemed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-sky-100 text-slate-500">
                      <th className="py-2.5 pr-4 font-semibold">Reward Item</th>
                      <th className="py-2.5 pr-4 font-semibold">Player ID / Email</th>
                      <th className="py-2.5 pr-4 font-semibold">Delivery Code</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Amount</th>
                      <th className="py-2.5 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-50">
                    {redemptions.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 pr-4 font-bold text-slate-900">{ord.itemName}</td>
                        <td className="py-3 pr-4 text-slate-600">{ord.targetAccountId}</td>
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => copyCode(ord.deliveryCode)}
                            className="font-mono font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
                          >
                            {ord.deliveryCode}
                            <Copy className="w-3 h-3" />
                          </button>
                        </td>
                        <td className="py-3 pr-4 text-right font-bold tabular-nums">₹{ord.costInr}</td>
                        <td className="py-3 text-right font-semibold text-emerald-600 capitalize">{ord.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DEPOSIT VIA UPI REDIRECT (HIDE UPI ID) */}
      {activeTab === 'deposit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Deposit Funds via Secure UPI Redirect</h2>
              <p className="text-xs text-slate-500 mt-1">
                Merchant UPI ID is strictly hidden for privacy and security. Complete payment via the verified gateway QR or Android UPI app redirect, then enter your UTR number.
              </p>
            </div>

            {!gatewaySession ? (
              <form onSubmit={handleStartUpiCheckout} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Quick Select Amount (INR)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['100', '250', '500', '1000'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDepositAmount(amt)}
                        className={`py-2.5 rounded-xl text-xs font-bold border min-h-[42px] tabular-nums ${
                          depositAmount === amt
                            ? 'border-sky-500 bg-sky-50 text-sky-700'
                            : 'border-sky-100 bg-white text-slate-700'
                        }`}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Custom Deposit Amount (₹10 – ₹100,000)</label>
                  <input
                    type="number"
                    min={10}
                    max={100000}
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm font-bold tabular-nums"
                  />
                </div>

                <button
                  type="submit"
                  disabled={depositBusy}
                  className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 min-h-[48px]"
                >
                  <CreditCard className="w-4 h-4" />
                  {depositBusy ? 'Creating Masked Session...' : 'Generate UPI Pay Redirect'}
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 flex flex-col sm:flex-row items-center gap-5">
                  <div className="w-40 h-40 rounded-2xl bg-white p-2 border border-sky-100 shrink-0 flex items-center justify-center">
                    <img
                      src={gatewaySession.qrImageUrl}
                      alt="Verified Merchant Payment QR"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <div className="space-y-2 text-center sm:text-left">
                    <p className="text-xs font-bold text-sky-700 inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      {gatewaySession.upiIdMasked}
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                      ₹{gatewaySession.amountInr.toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-600">
                      Session: <span className="font-mono font-semibold">{gatewaySession.gatewaySessionId}</span>
                    </p>
                    {gatewaySession.hasDeepLink && gatewaySession.upiRedirectUrl ? (
                      <a
                        href={gatewaySession.upiRedirectUrl}
                        className="btn-pink-gradient inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold min-h-[42px]"
                      >
                        Redirect to Pay in UPI App
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        Scan the official merchant QR in Google Pay, PhonePe, or Paytm to complete payment.
                      </p>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSubmitUtr} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Enter 12-Digit UPI UTR / Transaction Reference
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      maxLength={36}
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="e.g. 432910948215"
                      className="w-full px-4 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm font-mono"
                    />
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="submit"
                      disabled={depositBusy}
                      className="btn-pink-gradient flex-1 py-3 px-4 rounded-xl text-xs font-bold min-h-[44px]"
                    >
                      {depositBusy ? 'Submitting...' : 'Submit Payment Reference'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGatewaySession(null)}
                      className="px-4 py-3 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-700 min-h-[44px]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Deposit Verification Status</h3>
            {deposits.length === 0 ? (
              <p className="text-xs text-slate-500">No deposit requests submitted yet.</p>
            ) : (
              <div className="divide-y divide-sky-100">
                {deposits.map((dep) => (
                  <div key={dep.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900 font-mono">UTR: {dep.utrRef}</p>
                      <p className="text-[11px] text-slate-500">
                        Session {dep.gatewaySessionId} · {dep.adminNote || 'Awaiting Admin review'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold tabular-nums">₹{dep.amountInr}</p>
                      <p
                        className={`text-xs font-semibold capitalize ${
                          dep.status === 'approved'
                            ? 'text-emerald-600'
                            : dep.status === 'rejected'
                              ? 'text-rose-600'
                              : 'text-amber-600'
                        }`}
                      >
                        {dep.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: WITHDRAWAL WITH VIP TIER PERKS */}
      {activeTab === 'withdraw' && (
        <div className="space-y-6">
          {/* VIP Withdrawal Status Strip */}
          <div className="glass-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {activePlan?.name} Withdrawal Perks ({feePct}% Fee)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {account.membershipTier === 'diamond'
                    ? 'Diamond VIP active: 0% withdrawal fee and instant priority payout processing.'
                    : `Upgrade to Silver (3%), Gold (1.5%), or Diamond VIP (0% fee & instant priority) to save on every payout.`}
                </p>
              </div>
            </div>
            {onNavigateMembership && account.membershipTier !== 'diamond' && (
              <button
                type="button"
                onClick={onNavigateMembership}
                className="btn-pink-gradient px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap min-h-[42px] inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Upgrade VIP (0% Fee)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Request Wallet Withdrawal</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Minimum withdrawal: ₹100 · {activePlan?.name} fee: {feePct}%
                </p>
              </div>

              <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Amount (INR)</label>
                  <input
                    type="number"
                    min={100}
                    max={Math.max(100, account.walletBalance)}
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payout Destination (Bank / Masked Tag)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={80}
                    value={withdrawDest}
                    onChange={(e) => setWithdrawDest(e.target.value)}
                    placeholder="e.g. HDFC Savings ****4821 or Verified Handle"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm"
                  />
                </div>

                <div className="rounded-2xl bg-sky-50/70 border border-sky-100 p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Gross Request</span>
                    <span className="font-bold tabular-nums">₹{grossWd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Platform Fee ({activePlan?.name} · {feePct}%)
                    </span>
                    <span className="font-semibold text-rose-600 tabular-nums">-₹{feeAmount.toFixed(2)}</span>
                  </div>
                  {feePct < 5 && grossWd > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>VIP Fee Savings vs Free (5%)</span>
                      <span className="font-bold tabular-nums">
                        +₹{Math.max(0, (grossWd * 0.05) - feeAmount).toFixed(2)} saved
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-sky-200/70">
                    <span className="font-bold text-slate-900">Net Payout</span>
                    <span className="font-extrabold text-emerald-700 tabular-nums">₹{netWd.toFixed(2)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
                  Protected by Admin review & automated fraud checks.
                </p>

                <button
                  type="submit"
                  disabled={withdrawBusy || grossWd < 100 || grossWd > account.walletBalance}
                  className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold min-h-[48px] disabled:opacity-50"
                >
                  {withdrawBusy ? 'Submitting...' : 'Submit Withdrawal Request'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 space-y-6">
              {/* VIP Fee & Speed Comparison Table */}
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">VIP Withdrawal Fee Comparison</h3>
                  <span className="text-xs text-slate-500 tabular-nums">On ₹{grossWd.toFixed(0)}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-sky-100 text-slate-500">
                        <th className="py-2 pr-2 font-semibold">VIP Level</th>
                        <th className="py-2 pr-2 font-semibold">Priority</th>
                        <th className="py-2 pr-2 font-semibold text-right">Fee</th>
                        <th className="py-2 pr-2 font-semibold text-right">You Receive</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-50">
                      {plans.map((p) => {
                        const isCur = p.id === account.membershipTier;
                        const pFee = Math.round(((grossWd * p.withdrawalFeePct) / 100) * 100) / 100;
                        const pNet = Math.max(0, Math.round((grossWd - pFee) * 100) / 100);
                        const speed =
                          p.id === 'diamond'
                            ? 'Instant VIP'
                            : p.id === 'gold'
                              ? 'Express 4–8h'
                              : p.id === 'silver'
                                ? 'Priority 12–24h'
                                : 'Standard 24–48h';
                        return (
                          <tr key={p.id} className={isCur ? 'bg-sky-50/70' : ''}>
                            <td className="py-2.5 pr-2 font-bold text-slate-900">
                              {p.name}
                              {isCur && <span className="ml-1 text-[10px] text-sky-600">(Active)</span>}
                            </td>
                            <td className="py-2.5 pr-2 text-slate-600">{speed}</td>
                            <td className="py-2.5 pr-2 text-right font-semibold tabular-nums">{p.withdrawalFeePct}%</td>
                            <td className="py-2.5 pr-2 text-right font-extrabold text-emerald-700 tabular-nums">
                              ₹{pNet.toFixed(2)}
                            </td>
                            <td className="py-2.5 text-right">
                              {isCur ? (
                                <span className="text-[11px] font-bold text-sky-600">Current</span>
                              ) : p.monthlyPriceInr === 0 ? (
                                <span className="text-[11px] text-slate-400">—</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await upgradeMembership(p);
                                    } catch (err) {
                                      showNotice('error', err instanceof Error ? err.message : 'Upgrade failed.');
                                    }
                                  }}
                                  className="text-[11px] font-bold text-sky-600 hover:underline whitespace-nowrap"
                                >
                                  Activate (₹{p.monthlyPriceInr})
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Withdrawal History */}
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900">Withdrawal Requests</h3>
                {withdrawals.length === 0 ? (
                  <p className="text-xs text-slate-500">No withdrawal requests submitted yet.</p>
                ) : (
                  <div className="divide-y divide-sky-100">
                    {withdrawals.map((wd) => (
                      <div key={wd.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{wd.destinationLabel}</p>
                          <p className="text-[11px] text-slate-500">
                            Gross ₹{wd.grossAmountInr} · Fee ₹{wd.feeInr} · Net ₹{wd.netAmountInr}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-bold capitalize ${
                            wd.status === 'approved'
                              ? 'text-emerald-600'
                              : wd.status === 'rejected'
                                ? 'text-rose-600'
                                : 'text-amber-600'
                          }`}
                        >
                          {wd.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FULL LEDGER HISTORY */}
      {activeTab === 'history' && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Complete Transaction Ledger</h2>
            <span className="text-xs text-slate-500 tabular-nums">{transactions.length} entries</span>
          </div>

          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500">No ledger entries recorded yet.</p>
          ) : (
            <div className="divide-y divide-sky-100">
              {transactions.map((tx) => (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4">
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
                      <p className="text-sm font-semibold text-slate-900 truncate">{tx.description}</p>
                      <p className="text-xs text-slate-500">
                        {tx.type.replace(/_/g, ' ')} · {tx.status}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-sm font-extrabold tabular-nums shrink-0 ${
                      tx.direction === 'credit' ? 'text-emerald-600' : 'text-slate-900'
                    }`}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}₹{tx.amountInr.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Redeem Confirmation Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-600">{selectedItem.badgeText}</span>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{selectedItem.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{selectedItem.subtitle}</p>
            </div>

            <form onSubmit={handleRedeemConfirm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {selectedItem.targetLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={80}
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  placeholder={selectedItem.targetPlaceholder}
                  className="w-full px-4 py-3 rounded-xl bg-sky-50/40 border border-sky-200 focus:border-sky-500 focus:outline-none text-sm"
                />
              </div>

              <div className="rounded-2xl bg-sky-50/60 p-3.5 flex items-center justify-between text-xs">
                <span className="text-slate-600">Instant Debit Amount</span>
                <span className="text-base font-extrabold text-slate-900 tabular-nums">₹{selectedItem.costInr}</span>
              </div>

              {totalSpendable < selectedItem.costInr && (
                <p className="text-xs text-rose-600 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Insufficient balance (Available: ₹{totalSpendable.toFixed(2)}). Earn rewards or deposit via UPI.
                </p>
              )}

              <button
                type="submit"
                disabled={redeemBusy || totalSpendable < selectedItem.costInr}
                className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {redeemBusy ? 'Delivering Code...' : `Confirm Instant Redeem (₹${selectedItem.costInr})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
