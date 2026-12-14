import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AnimeAvatar } from './AnimeAvatar';
import { DEFAULT_AVATAR_CONFIG } from '../data/catalog';

export const AuthScreen: React.FC = () => {
  const {
    firebaseUser,
    isEmailVerified,
    loginWithGoogle,
    loginWithFacebook,
    loginWithEmail,
    signupWithEmail,
    resetPassword,
    resendVerification,
    refreshVerification,
    logout,
    enterDemoSandbox,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'signup' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'This sign-in provider is not yet enabled in Firebase Console → Authentication → Sign-in method. You can sign in immediately with Google or enable Email/Facebook in your Firebase project.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Sign-in popup was closed before completing.';
    }
    if (msg.includes('auth/invalid-credential')) {
      return 'Invalid email or password.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    return msg;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (tab === 'login') {
        await loginWithEmail(email, password);
      } else if (tab === 'signup') {
        if (!name.trim()) throw new Error('Please enter your display name.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await signupWithEmail(name, email, password, referralCode);
        setInfo('Account created! Please check your inbox and verify your email to unlock Firestore writes.');
      } else {
        await resetPassword(email);
        setInfo('Password reset link sent to your email address.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleProvider = async (provider: 'google' | 'facebook') => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (provider === 'google') await loginWithGoogle();
      else await loginWithFacebook();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Verification gate if user signed up via Email/Password and hasn't verified yet
  if (firebaseUser && !isEmailVerified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F8FBFF] via-[#EFF6FF] to-[#E0F2FE] flex items-center justify-center p-4">
        <div className="glass-card max-w-md w-full rounded-3xl p-7 space-y-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
            <Mail className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">Verify your email</h1>
            <p className="text-sm text-slate-600">
              We sent a verification link to <span className="font-semibold text-slate-900">{firebaseUser.email}</span>.
              Verify your email to secure your wallet ledger and dataset consents.
            </p>
          </div>
          {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</p>}
          {info && <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">{info}</p>}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={refreshVerification}
              className="btn-pink-gradient w-full py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4" />
              I Verified My Email — Continue
            </button>
            <button
              type="button"
              onClick={async () => {
                await resendVerification();
                setInfo('Verification email resent.');
              }}
              className="w-full py-3 px-4 rounded-xl text-sm font-semibold bg-white border border-sky-200 text-slate-700 hover:bg-sky-50 inline-flex items-center justify-center gap-2 min-h-[44px]"
            >
              <RefreshCw className="w-4 h-4" />
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2.5 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Sign out and use another account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FBFF] via-[#EFF6FF] to-[#E0F2FE] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Brand Showcase */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-8 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xl font-extrabold tracking-tight text-slate-900">DATA SELL PRO</span>
              <span className="text-xs font-semibold text-sky-600">Android-First Fintech</span>
            </div>

            <div className="space-y-3 pt-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
                Monetize eligible datasets with explicit consent.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Earn real rewards from verified research datasets, paid surveys, and daily streaks—then redeem Google Play gift cards, Free Fire Diamonds, BGMI UC, or UPI withdrawals.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-white/85 border border-sky-100 p-4 space-y-1">
                <p className="text-xs text-slate-500">Live Wallet Ledger</p>
                <p className="text-sm font-bold text-slate-900">Zero Fake Balances</p>
              </div>
              <div className="rounded-2xl bg-white/85 border border-sky-100 p-4 space-y-1">
                <p className="text-xs text-slate-500">Instant Digital Store</p>
                <p className="text-sm font-bold text-slate-900">Gift Cards & Top-Ups</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-sky-100">
            <div className="flex items-center gap-3">
              <AnimeAvatar config={DEFAULT_AVATAR_CONFIG} size={48} />
              <div>
                <p className="text-xs font-bold text-slate-900">Editable Anime Avatars</p>
                <p className="text-xs text-slate-500">Custom outfits, hair, frames & VIP tiers</p>
              </div>
            </div>
            <button
              type="button"
              onClick={enterDemoSandbox}
              className="py-2.5 px-4 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-sky-700 hover:bg-sky-50 whitespace-nowrap min-h-[44px] inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Try Demo Sandbox
            </button>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-center space-y-6">
          <div className="flex items-center gap-1 p-1 bg-sky-50/90 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
                setInfo('');
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all min-h-[40px] ${
                tab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError('');
                setInfo('');
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all min-h-[40px] ${
                tab === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('forgot');
                setError('');
                setInfo('');
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all min-h-[40px] ${
                tab === 'forgot' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reset
            </button>
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 leading-relaxed">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-700 leading-relaxed">
              {info}
            </div>
          )}

          {/* Social Auth */}
          {tab !== 'forgot' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleProvider('google')}
                className="w-full py-3 px-4 rounded-xl bg-white border border-sky-200 hover:border-sky-400 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-2 min-h-[46px] transition-all"
              >
                <span className="w-5 h-5 rounded-full bg-sky-50 text-sky-600 font-extrabold inline-flex items-center justify-center">G</span>
                Continue with Google
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleProvider('facebook')}
                className="w-full py-3 px-4 rounded-xl bg-white border border-sky-200 hover:border-sky-400 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-2 min-h-[46px] transition-all"
              >
                <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 font-extrabold inline-flex items-center justify-center">f</span>
                Continue with Facebook
              </button>
            </div>
          )}

          {tab !== 'forgot' && (
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-sky-100" />
              <span>or with email</span>
              <div className="h-px flex-1 bg-sky-100" />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Display Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name or handle"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm"
                />
              </div>
            </div>

            {tab !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Referral Code (Optional)</label>
                <input
                  type="text"
                  maxLength={24}
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="DSP-XXXXXX"
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm font-mono"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-pink-gradient w-full py-3.5 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-60"
            >
              {busy
                ? 'Processing...'
                : tab === 'login'
                  ? 'Sign In to Live Wallet'
                  : tab === 'signup'
                    ? 'Create Free Account'
                    : 'Send Password Reset Email'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
            <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
            Firebase Auth protected · Explicit consent required before every dataset submission.
          </p>
        </div>
      </div>
    </div>
  );
};
