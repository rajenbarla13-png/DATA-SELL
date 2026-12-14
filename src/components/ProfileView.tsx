import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AvatarConfig } from '../types';
import { AvatarEditor } from './AnimeAvatar';

export const ProfileView: React.FC = () => {
  const {
    account,
    firebaseUser,
    mode,
    setMode,
    saveProfileAndAvatar,
    logout,
    showNotice,
  } = useApp();

  const [displayName, setDisplayName] = useState(account?.displayName || '');
  const [avatarDraft, setAvatarDraft] = useState<AvatarConfig | null>(account?.avatarConfig || null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (account) {
      setDisplayName(account.displayName);
      setAvatarDraft(account.avatarConfig);
    }
  }, [account]);

  if (!account || !avatarDraft) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveProfileAndAvatar(displayName, avatarDraft);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Account Security & Mode Switcher */}
      <div className="glass-card rounded-3xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-sky-500" />
            Account & Privacy Controls
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Display Name</label>
              <input
                type="text"
                maxLength={64}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 focus:border-sky-400 focus:outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verified Email</label>
              <input
                type="text"
                disabled
                value={account.email}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            PII is strictly isolated inside private user records and never shared on public leaderboards.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 space-y-2">
            <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-500" />
              Workspace Mode
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!firebaseUser}
                onClick={() => setMode('live')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold min-h-[40px] ${
                  mode === 'live'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-sky-100 disabled:opacity-50'
                }`}
              >
                Live Account
              </button>
              <button
                type="button"
                onClick={() => setMode('demo')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold min-h-[40px] ${
                  mode === 'demo'
                    ? 'bg-sky-500 text-white'
                    : 'bg-white text-slate-700 border border-sky-100'
                }`}
              >
                Demo Sandbox
              </button>
            </div>
          </div>

          {firebaseUser && (
            <button
              type="button"
              onClick={logout}
              className="w-full py-3 px-4 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center justify-center gap-2 min-h-[44px]"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Anime Avatar Studio */}
      <AvatarEditor value={avatarDraft} onChange={setAvatarDraft} onSave={handleSave} saving={saving} />
    </div>
  );
};
