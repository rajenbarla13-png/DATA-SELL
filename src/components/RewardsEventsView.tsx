import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Flame,
  Gift,
  Share2,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { MembershipTier, Survey } from '../types';
import { AnimeAvatar } from './AnimeAvatar';

const SPIN_SLICES = [
  { label: '₹5', value: 5, color: '#F0F9FF' },
  { label: '₹12', value: 12, color: '#E0F2FE' },
  { label: '₹25', value: 25, color: '#BAE6FD' },
  { label: '₹8', value: 8, color: '#FFFFFF' },
  { label: '₹40', value: 40, color: '#0284C7' },
  { label: '₹15', value: 15, color: '#7DD3FC' },
];

const TIER_RANK: Record<MembershipTier, number> = {
  free: 0,
  silver: 1,
  gold: 2,
  diamond: 3,
};

export const RewardsEventsView: React.FC = () => {
  const {
    account,
    plans,
    surveys,
    surveySubmissions,
    events,
    referrals,
    leaderboard,
    claimDailyCheckIn,
    claimSpinReward,
    submitSurveyAnswers,
    showNotice,
  } = useApp();

  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [activeSurvey, setActiveSurvey] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittingSurvey, setSubmittingSurvey] = useState(false);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === account?.membershipTier) || plans[0],
    [account?.membershipTier, plans],
  );

  if (!account) return null;

  const today = new Date().toISOString().slice(0, 10);
  const checkedInToday = account.lastCheckInDate === today;
  const spunToday = account.lastSpinDate === today;

  const earnedBadges: string[] = [
    'Verified Account',
    ...(account.streakDays >= 3 ? ['3-Day Streak'] : []),
    ...(account.totalEarnings >= 100 ? ['First ₹100 Earned'] : []),
    ...(account.membershipTier !== 'free' ? [`${account.membershipTier.toUpperCase()} VIP`] : []),
    ...(referrals.length >= 1 ? ['Community Inviter'] : []),
  ];

  const handleSpin = () => {
    if (spinning || spunToday) return;
    setSpinning(true);
    const chosenIdx = Math.floor(Math.random() * SPIN_SLICES.length);
    const sliceAngle = 360 / SPIN_SLICES.length;
    const targetRotation = wheelAngle + 1440 + (360 - chosenIdx * sliceAngle - sliceAngle / 2);
    setWheelAngle(targetRotation);

    setTimeout(async () => {
      try {
        await claimSpinReward(SPIN_SLICES[chosenIdx].value);
      } catch (err) {
        showNotice('error', err instanceof Error ? err.message : 'Spin claim failed.');
      } finally {
        setSpinning(false);
      }
    }, 2400);
  };

  const handleSurveySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSurvey) return;
    const orderedAnswers = activeSurvey.questions.map((q) => answers[q.id] || q.options[0] || '');
    setSubmittingSurvey(true);
    try {
      await submitSurveyAnswers(activeSurvey, orderedAnswers);
      setActiveSurvey(null);
      setAnswers({});
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Could not submit survey.');
    } finally {
      setSubmittingSurvey(false);
    }
  };

  const copyReferral = () => {
    const shareText = `Join DATA SELL PRO with my referral code ${account.referralCode}`;
    void navigator.clipboard?.writeText(shareText);
    showNotice('info', `Copied referral invite (${account.referralCode})!`);
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Daily Check-in Streak + Spin & Win */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Daily Check-in Streak */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-sky-500" />
                Daily Check-In Streak
              </h2>
              <span className="text-xs font-bold text-sky-600 tabular-nums">
                {account.streakDays} Days Active
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Check in every day for ₹{Math.min(100, Math.round(15 * (activePlan?.rewardMultiplier || 1)))} reward credit ({activePlan?.rewardMultiplier}x tier multiplier).
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const completed = account.streakDays % 7 >= day || (account.streakDays > 0 && account.streakDays % 7 === 0);
              return (
                <div
                  key={day}
                  className={`rounded-2xl py-3 px-1 text-center border ${
                    completed
                      ? 'bg-sky-500 border-sky-500 text-white'
                      : 'bg-white border-sky-100 text-slate-600'
                  }`}
                >
                  <p className="text-[10px] font-semibold">D{day}</p>
                  <Gift className="w-4 h-4 mx-auto my-1" />
                  <p className="text-[10px] font-bold tabular-nums">₹{day === 7 ? 30 : 15}</p>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={checkedInToday}
            onClick={async () => {
              try {
                await claimDailyCheckIn();
              } catch (err) {
                showNotice('error', err instanceof Error ? err.message : 'Check-in failed.');
              }
            }}
            className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold min-h-[48px] disabled:opacity-50"
          >
            {checkedInToday ? 'Checked In Today — Come Back Tomorrow' : 'Claim Today’s Check-In Bonus'}
          </button>
        </div>

        {/* Spin & Win Wheel */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
            <div className="absolute -top-2 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-slate-900" />
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full transition-transform duration-[2300ms] ease-out"
              style={{ transform: `rotate(${wheelAngle}deg)` }}
            >
              {SPIN_SLICES.map((slice, i) => {
                const startAngle = (i * 360) / SPIN_SLICES.length - 90;
                const endAngle = ((i + 1) * 360) / SPIN_SLICES.length - 90;
                const rad1 = (startAngle * Math.PI) / 180;
                const rad2 = (endAngle * Math.PI) / 180;
                const x1 = 100 + 95 * Math.cos(rad1);
                const y1 = 100 + 95 * Math.sin(rad1);
                const x2 = 100 + 95 * Math.cos(rad2);
                const y2 = 100 + 95 * Math.sin(rad2);
                const midRad = ((startAngle + endAngle) / 2) * (Math.PI / 180);
                const tx = 100 + 62 * Math.cos(midRad);
                const ty = 100 + 62 * Math.sin(midRad);
                return (
                  <g key={slice.label + i}>
                    <path
                      d={`M100,100 L${x1},${y1} A95,95 0 0,1 ${x2},${y2} Z`}
                      fill={slice.color}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill={slice.value === 40 ? '#FFFFFF' : '#0F172A'}
                    >
                      {slice.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="18" fill="#0F172A" />
              <circle cx="100" cy="100" r="8" fill="#38BDF8" />
            </svg>
          </div>

          <div className="space-y-3 text-center sm:text-left flex-1">
            <h2 className="text-lg font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
              <Sparkles className="w-5 h-5 text-sky-500" />
              Spin & Win
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Spin daily to win instant reward credits multiplied by your {activePlan?.name} ({activePlan?.rewardMultiplier}x) perk.
            </p>
            <button
              type="button"
              disabled={spinning || spunToday}
              onClick={handleSpin}
              className="btn-pink-gradient w-full py-3 px-4 rounded-xl text-sm font-bold min-h-[46px] disabled:opacity-50"
            >
              {spinning ? 'Spinning...' : spunToday ? 'Daily Spin Claimed' : 'Spin Wheel Now'}
            </button>
          </div>
        </div>
      </div>

      {/* Survey Marketplace */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-sky-500" />
              Survey Marketplace
            </h2>
            <p className="text-xs text-slate-500">Paid, free & VIP surveys with Admin reward approval</p>
          </div>
          <span className="text-xs font-semibold text-slate-600">{surveySubmissions.length} Completed</span>
        </div>

        {surveys.length === 0 ? (
          <p className="text-xs text-slate-500">No active surveys published yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {surveys.map((srv) => {
              const eligible = TIER_RANK[account.membershipTier] >= TIER_RANK[srv.minTier];
              const existingSub = surveySubmissions.find((s) => s.surveyId === srv.id);
              return (
                <div key={srv.id} className="rounded-2xl bg-white border border-sky-100 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-600 uppercase">{srv.type} Survey</span>
                      <span className="text-slate-500">{srv.estimatedMinutes} min</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{srv.title}</h3>
                    <p className="text-xs text-slate-600">{srv.description}</p>
                  </div>

                  <div className="pt-2 border-t border-sky-50 flex items-center justify-between">
                    <span className="text-base font-extrabold text-slate-900 tabular-nums">₹{srv.rewardInr}</span>
                    {existingSub ? (
                      <span className="text-xs font-bold text-emerald-600 capitalize">{existingSub.status}</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!eligible}
                        onClick={() => {
                          setActiveSurvey(srv);
                          setAnswers({});
                        }}
                        className="btn-pink-gradient px-3.5 py-2 rounded-xl text-xs font-bold min-h-[38px] disabled:opacity-50"
                      >
                        {eligible ? 'Start Survey' : `${srv.minTier.toUpperCase()} Only`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Events, Missions & Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Events & Weekly Challenges</h3>
          {events.length === 0 ? (
            <p className="text-xs text-slate-500">No active events scheduled.</p>
          ) : (
            <div className="divide-y divide-sky-100">
              {events.map((evt) => (
                <div key={evt.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-sky-600 uppercase">{evt.cadence}</p>
                    <p className="text-sm font-bold text-slate-900">{evt.title}</p>
                    <p className="text-xs text-slate-600">{evt.description}</p>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums shrink-0">
                    +₹{evt.rewardPoints}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-sky-500" />
            Achievement Badges
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {earnedBadges.map((b) => (
              <div key={b} className="rounded-2xl bg-sky-50/70 border border-sky-100 p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Refer & Earn + Live Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-500" />
            Refer & Earn
          </h3>
          <p className="text-xs text-slate-600">
            Share your unique referral code. When friends sign up and verify their account, referrals appear in your tracker.
          </p>
          <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-slate-500">Your Referral Code</p>
              <p className="text-lg font-mono font-extrabold text-slate-900">{account.referralCode}</p>
            </div>
            <button
              type="button"
              onClick={copyReferral}
              className="btn-pink-gradient px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[42px]"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Share2 className="w-3.5 h-3.5 text-sky-500" />
            Referred Contributors: <span className="font-bold text-slate-900 tabular-nums">{referrals.length}</span>
          </div>
        </div>

        <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-sky-500" />
            Top Contributors Leaderboard
          </h3>
          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500">
              Leaderboard rankings populate live from verified contributors in Live Account mode.
            </p>
          ) : (
            <div className="divide-y divide-sky-100">
              {leaderboard.map((entry, idx) => (
                <div key={entry.uid} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-xs font-extrabold text-sky-600 tabular-nums">#{idx + 1}</span>
                    <AnimeAvatar config={entry.avatarConfig} size={36} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{entry.displayName}</p>
                      <p className="text-[11px] text-slate-500 uppercase">{entry.membershipTier}</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                    ₹{entry.totalEarnings.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Survey Runner Modal */}
      {activeSurvey && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-600">Reward: ₹{activeSurvey.rewardInr}</span>
              <button
                type="button"
                onClick={() => setActiveSurvey(null)}
                className="text-xs font-semibold text-slate-500"
              >
                Close
              </button>
            </div>
            <h3 className="text-lg font-bold text-slate-900">{activeSurvey.title}</h3>
            <form onSubmit={handleSurveySubmit} className="space-y-5">
              {activeSurvey.questions.map((q, idx) => (
                <div key={q.id} className="space-y-2">
                  <p className="text-xs font-bold text-slate-900">
                    {idx + 1}. {q.prompt}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-2.5 p-3 rounded-xl border border-sky-100 hover:border-sky-300 cursor-pointer text-xs text-slate-700"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          required
                          checked={(answers[q.id] || '') === opt}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className="accent-sky-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="submit"
                disabled={submittingSurvey}
                className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold min-h-[48px]"
              >
                {submittingSurvey ? 'Submitting...' : 'Submit Survey Responses'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
