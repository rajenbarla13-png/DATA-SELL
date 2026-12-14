import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  FileCheck2,
  Lock,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DATA_SELL_RATE_PER_GB } from '../data/catalog';
import { DatasetListing, DatasetSubmission, MembershipTier } from '../types';
import { DataSellAnalysisCard } from './DataSellAnalysisCard';

const TIER_RANK: Record<MembershipTier, number> = {
  free: 0,
  silver: 1,
  gold: 2,
  diamond: 3,
};

interface MarketplaceViewProps {
  onNavigateMembership?: () => void;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({ onNavigateMembership }) => {
  const {
    account,
    plans,
    listings,
    submissions,
    consents,
    submitDatasetWithConsent,
    withdrawPendingDataset,
    showNotice,
  } = useApp();

  const [catFilter, setCatFilter] = useState<string>('All');
  const [selectedListing, setSelectedListing] = useState<DatasetListing | null>(null);
  const [summary, setSummary] = useState('');
  const [volumeGb, setVolumeGb] = useState('2');
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewSubmission, setPreviewSubmission] = useState<DatasetSubmission | null>(null);

  if (!account) return null;

  const activePlan = plans.find((p) => p.id === account.membershipTier) || plans[0];
  const multiplier = activePlan?.rewardMultiplier || 1;

  const categories = ['All', ...Array.from(new Set(listings.map((l) => l.category)))];
  const filteredListings =
    catFilter === 'All' ? listings : listings.filter((l) => l.category === catFilter);

  const consentTextFor = (listing: DatasetListing) =>
    `I voluntarily submit this anonymized dataset for "${listing.title}" to ${listing.buyerOrg}. I confirm all personal identifiers (names, phone numbers, addresses, credentials) are excluded and grant non-exclusive research rights under DATA SELL PRO Privacy Policy.`;

  const isVolumeListing = (listing: DatasetListing) =>
    listing.id === 'ds_data_volume_2gb_35' || listing.category === 'Data Volume';

  const computeEffectivePayout = (listing: DatasetListing, gbVal: number) => {
    const cleanGb = Math.max(0.5, Math.min(100, gbVal || 2));
    if (isVolumeListing(listing)) {
      return Math.round(cleanGb * DATA_SELL_RATE_PER_GB * multiplier * 100) / 100;
    }
    return Math.round(listing.payoutInr * multiplier * 100) / 100;
  };

  const handleOpenVolumePreset = (gb: number) => {
    const targetListing =
      listings.find((l) => l.id === 'ds_data_volume_2gb_35') || listings[0] || null;
    if (!targetListing) {
      showNotice('info', 'No active dataset listings available yet. Publish listings from Admin Panel or test in Demo Sandbox.');
      return;
    }
    setSelectedListing(targetListing);
    setVolumeGb(String(gb));
    setSummary(`Anonymized telemetry export (${gb} GB bundle) prepared with PII scrubbed.`);
    setConsentChecked(false);
  };

  const handleSubmitDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;
    if (!consentChecked) {
      showNotice('error', 'Explicit consent must be checked before submitting.');
      return;
    }
    const gbNum = Math.max(0.5, Math.min(100, Number(volumeGb) || 2));
    const mbCount = Math.max(1, Math.round(gbNum * 1024));
    const payoutOverride = computeEffectivePayout(selectedListing, gbNum);

    setSubmitting(true);
    try {
      await submitDatasetWithConsent(
        selectedListing,
        `${summary.trim()} [Volume: ${gbNum} GB · Tier: ${activePlan?.name} ${multiplier}x]`,
        mbCount,
        consentTextFor(selectedListing),
        payoutOverride,
      );
      setSelectedListing(null);
      setSummary('');
      setConsentChecked(false);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Data Sell Rate & VIP Volume Analysis */}
      <DataSellAnalysisCard
        onNavigateMembership={onNavigateMembership}
        onSelectVolumePresetGb={handleOpenVolumePreset}
      />

      {/* Ethical Privacy Banner */}
      <div className="glass-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Consent-First Data Marketplace</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Zero unauthorized scraping or resale. Every submission writes an immutable consent record before entering review.
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-sky-700 whitespace-nowrap">
          {submissions.length} Submissions
        </span>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] transition-all ${
              catFilter === cat
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-white border border-sky-100 text-slate-700 hover:border-sky-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Dataset Listings Grid */}
      {filteredListings.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center space-y-2">
          <Database className="w-8 h-8 text-sky-400 mx-auto" />
          <p className="text-sm font-bold text-slate-900">No active dataset listings available</p>
          <p className="text-xs text-slate-500">
            Listings appear here once published by an Administrator in the Admin Panel (or in Demo Sandbox).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredListings.map((listing) => {
            const eligible = TIER_RANK[account.membershipTier] >= TIER_RANK[listing.minTier];
            const boostedPayout = Math.round(listing.payoutInr * multiplier * 100) / 100;
            const vipBonus = Math.round((boostedPayout - listing.payoutInr) * 100) / 100;
            return (
              <div key={listing.id} className="glass-card rounded-3xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-sky-600">
                      {listing.category} · {listing.buyerOrg}
                    </span>
                    <span className="text-slate-500 uppercase font-semibold">{listing.minTier} tier+</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">{listing.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{listing.description}</p>
                  <div className="rounded-2xl bg-sky-50/70 border border-sky-100 p-3">
                    <p className="text-[11px] font-bold text-slate-700">Buyer Requirements</p>
                    <p className="text-xs text-slate-600 mt-0.5">{listing.requirements}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-sky-100 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] text-slate-500">
                      Base ₹{listing.payoutInr} {vipBonus > 0 ? `+ ₹${vipBonus} VIP` : ''}
                    </p>
                    <p className="text-xl font-extrabold text-slate-900 tabular-nums">₹{boostedPayout}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!eligible}
                    onClick={() => {
                      setSelectedListing(listing);
                      setSummary('');
                      setVolumeGb('2');
                      setConsentChecked(false);
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] inline-flex items-center gap-2 ${
                      eligible
                        ? 'btn-pink-gradient'
                        : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {eligible ? (
                      <>
                        <UploadCloud className="w-4 h-4" />
                        Submit Dataset
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        Requires {listing.minTier.toUpperCase()}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* User Submissions & Status Tracker */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Your Submitted Datasets & Consent Audit</h3>
            <p className="text-xs text-slate-500">Preview payloads or withdraw pending submissions anytime</p>
          </div>
        </div>

        {submissions.length === 0 ? (
          <p className="text-xs text-slate-500">You have not submitted any datasets yet.</p>
        ) : (
          <div className="divide-y divide-sky-100">
            {submissions.map((sub) => (
              <div key={sub.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{sub.listingTitle}</p>
                  <p className="text-xs text-slate-500">
                    {sub.category} · {(sub.recordCount / 1024).toFixed(2)} GB · Consent #{sub.consentId.slice(-6)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums">₹{sub.payoutInr}</span>
                  <span
                    className={`text-xs font-bold capitalize ${
                      sub.status === 'paid' || sub.status === 'approved'
                        ? 'text-emerald-600'
                        : sub.status === 'rejected'
                          ? 'text-rose-600'
                          : 'text-amber-600'
                    }`}
                  >
                    {sub.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewSubmission(sub)}
                    className="p-2 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 min-h-[36px] min-w-[36px] inline-flex items-center justify-center"
                    aria-label="Preview submission"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {sub.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => withdrawPendingDataset(sub.id)}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 min-h-[36px] min-w-[36px] inline-flex items-center justify-center"
                      aria-label="Remove pending submission"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit Consent & Submit Modal */}
      {selectedListing && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-600">Explicit Consent Required</span>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{selectedListing.title}</h3>
              <p className="text-xs text-slate-500 mt-1">
                Buyer: {selectedListing.buyerOrg} · Tier Multiplier: {activePlan?.name} ({multiplier}x)
              </p>
            </div>

            <form onSubmit={handleSubmitDataset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Data Volume (GB) — Base Rate 2 GB = ₹35
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  required
                  value={volumeGb}
                  onChange={(e) => setVolumeGb(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-sky-50/30 border border-sky-200 focus:border-sky-500 focus:outline-none text-sm font-bold tabular-nums"
                />
                <p className="text-[11px] text-sky-700 font-semibold mt-1 tabular-nums">
                  Estimated Payout with {activePlan?.name}: ₹
                  {computeEffectivePayout(selectedListing, Number(volumeGb)).toFixed(2)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Anonymized Dataset Summary / Sample Metrics
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={900}
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe or paste your anonymized structured summary (no names, phone numbers, or private PII)..."
                  className="w-full px-4 py-3 rounded-xl bg-sky-50/30 border border-sky-200 focus:border-sky-500 focus:outline-none text-sm"
                />
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl bg-sky-50/70 border border-sky-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-sky-600 rounded"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  {consentTextFor(selectedListing)}
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !consentChecked}
                className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-50"
              >
                <FileCheck2 className="w-4 h-4" />
                {submitting ? 'Recording Consent & Submitting...' : 'Sign Consent & Submit Dataset'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Preview Submission Modal */}
      {previewSubmission && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-600">Dataset Submission Preview</span>
              <button
                type="button"
                onClick={() => setPreviewSubmission(null)}
                className="text-xs font-semibold text-slate-500"
              >
                Close
              </button>
            </div>
            <h4 className="text-base font-bold text-slate-900">{previewSubmission.listingTitle}</h4>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 whitespace-pre-wrap">
              {previewSubmission.summary}
            </div>
            {(() => {
              const c = consents.find((item) => item.id === previewSubmission.consentId);
              return c ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Consent Verified: {c.consentText}</span>
                </div>
              ) : null;
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
