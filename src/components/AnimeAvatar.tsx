import React from 'react';
import { AvatarConfig } from '../types';
import { Check, Sparkles, User } from 'lucide-react';

export const HAIR_COLORS: { id: string; label: string; hex: string; shadow: string }[] = [
  { id: 'sky_blue', label: 'Sky Blue', hex: '#38BDF8', shadow: '#0284C7' },
  { id: 'cobalt_blue', label: 'Cobalt Wave', hex: '#3B82F6', shadow: '#1D4ED8' },
  { id: 'midnight_ink', label: 'Midnight Ink', hex: '#1E293B', shadow: '#0F172A' },
  { id: 'platinum_silver', label: 'Silver Mist', hex: '#E2E8F0', shadow: '#94A3B8' },
  { id: 'lavender_iris', label: 'Lavender', hex: '#C4B5FD', shadow: '#7C3AED' },
  { id: 'honey_amber', label: 'Honey Gold', hex: '#FCD34D', shadow: '#D97706' },
  { id: 'rose_pink', label: 'Sakura Pink', hex: '#F472B6', shadow: '#DB2777' },
];

export const HAIR_STYLES: { id: string; label: string; gender: 'female' | 'male' | 'both' }[] = [
  { id: 'sakura_bob', label: 'Breeze Bob', gender: 'female' },
  { id: 'twin_tails', label: 'Twin Tails', gender: 'female' },
  { id: 'long_wave', label: 'Silky Long', gender: 'female' },
  { id: 'spiky_shonen', label: 'Spiky Hero', gender: 'male' },
  { id: 'curtain_part', label: 'Curtain Part', gender: 'male' },
  { id: 'slick_undercut', label: 'Clean Fade', gender: 'male' },
];

export const OUTFITS: { id: string; label: string; primary: string; trim: string }[] = [
  { id: 'pastel_hoodie', label: 'Sky Hoodie', primary: '#BAE6FD', trim: '#0284C7' },
  { id: 'tech_jacket', label: 'Tech Cyber Jacket', primary: '#0F172A', trim: '#38BDF8' },
  { id: 'sailor_uniform', label: 'Academy Blazer', primary: '#FFFFFF', trim: '#0EA5E9' },
  { id: 'rose_turtleneck', label: 'Ice Knit', primary: '#E0F2FE', trim: '#2563EB' },
  { id: 'mint_streetwear', label: 'Mint Streetwear', primary: '#D1FAE5', trim: '#059669' },
];

export const ACCESSORIES: { id: string; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'cat_ears', label: 'Neko Ears' },
  { id: 'headphones', label: 'Studio Headphones' },
  { id: 'glasses', label: 'Round Glasses' },
  { id: 'crown', label: 'VIP Tiara' },
];

export const BG_STYLES: { id: string; label: string; gradient: [string, string] }[] = [
  { id: 'blush_sky', label: 'Ice Sky', gradient: ['#F0F9FF', '#BAE6FD'] },
  { id: 'sakura_sunset', label: 'Cloud Blue', gradient: ['#EFF6FF', '#BFDBFE'] },
  { id: 'pearl_white', label: 'Pearl White', gradient: ['#FFFFFF', '#F8FAFC'] },
  { id: 'lavender_cloud', label: 'Arctic Mist', gradient: ['#ECFEFF', '#E0F2FE'] },
  { id: 'starlight_slate', label: 'Midnight Navy', gradient: ['#0F172A', '#0C4A6E'] },
];

export const FRAME_STYLES: { id: string; label: string; ringClass: string }[] = [
  { id: 'none', label: 'Minimal', ringClass: 'ring-1 ring-sky-200/80' },
  { id: 'rose_ring', label: 'Sky Glow', ringClass: 'ring-2 ring-sky-400 shadow-md shadow-sky-200/70' },
  { id: 'silver_tier', label: 'Silver Frame', ringClass: 'ring-2 ring-slate-400 shadow-md shadow-slate-200' },
  { id: 'gold_tier', label: 'Gold Frame', ringClass: 'ring-2 ring-amber-400 shadow-md shadow-amber-200/70' },
  { id: 'diamond_prism', label: 'Diamond Prism', ringClass: 'ring-3 ring-blue-500 shadow-lg shadow-sky-300/60' },
];

interface AnimeAvatarProps {
  config: AvatarConfig;
  size?: number;
  className?: string;
}

export const AnimeAvatar: React.FC<AnimeAvatarProps> = ({ config, size = 64, className = '' }) => {
  const hair = HAIR_COLORS.find((c) => c.id === config.hairColor) || HAIR_COLORS[0];
  const outfit = OUTFITS.find((o) => o.id === config.outfit) || OUTFITS[0];
  const bg = BG_STYLES.find((b) => b.id === config.bgStyle) || BG_STYLES[0];
  const frame = FRAME_STYLES.find((f) => f.id === config.frameStyle) || FRAME_STYLES[1];
  const gradId = `av-bg-${config.bgStyle}-${config.gender}`;
  const skinTone = '#FFE7DC';
  const skinShadow = '#F7C9B6';

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-full overflow-hidden shrink-0 select-none ${frame.ringClass} ${className}`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-label="Anime Avatar">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bg.gradient[0]} />
            <stop offset="100%" stopColor={bg.gradient[1]} />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#${gradId})`} />

        {/* Back hair */}
        {config.hairStyle === 'long_wave' && (
          <path d="M26 52 Q22 86 24 118 L96 118 Q98 86 94 52 Q86 20 60 20 Q34 20 26 52 Z" fill={hair.shadow} />
        )}
        {config.hairStyle === 'twin_tails' && (
          <g fill={hair.shadow}>
            <path d="M28 50 Q10 72 16 108 Q26 105 34 78 Z" />
            <path d="M92 50 Q110 72 104 108 Q94 105 86 78 Z" />
          </g>
        )}
        {config.hairStyle === 'sakura_bob' && (
          <path d="M28 52 Q26 84 36 92 L84 92 Q94 84 92 52 Q86 22 60 22 Q34 22 28 52 Z" fill={hair.shadow} />
        )}

        {/* Outfit / Shoulders */}
        <path d="M20 120 Q24 90 60 88 Q96 90 100 120 Z" fill={outfit.primary} />
        <path d="M44 90 L60 104 L76 90" fill="none" stroke={outfit.trim} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        {config.outfit === 'pastel_hoodie' && (
          <>
            <line x1="51" y1="98" x2="51" y2="114" stroke={outfit.trim} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="69" y1="98" x2="69" y2="114" stroke={outfit.trim} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {/* Neck & Face */}
        <rect x="52" y="74" width="16" height="18" rx="6" fill={skinShadow} />
        <path
          d={
            config.gender === 'female'
              ? 'M36 48 Q36 26 60 26 Q84 26 84 48 Q84 74 60 82 Q36 74 36 48 Z'
              : 'M35 46 Q35 25 60 25 Q85 25 85 46 Q84 74 60 83 Q36 74 35 46 Z'
          }
          fill={skinTone}
        />

        {/* Blush */}
        <ellipse cx="44" cy="61" rx="5" ry="2.5" fill="#FB7185" opacity="0.35" />
        <ellipse cx="76" cy="61" rx="5" ry="2.5" fill="#FB7185" opacity="0.35" />

        {/* Anime Eyes */}
        <g>
          <ellipse cx="47" cy="54" rx="5" ry={config.gender === 'female' ? 6 : 5} fill="#1E1822" />
          <ellipse cx="73" cy="54" rx="5" ry={config.gender === 'female' ? 6 : 5} fill="#1E1822" />
          <circle cx="45.5" cy="52" r="2" fill="#FFFFFF" />
          <circle cx="71.5" cy="52" r="2" fill="#FFFFFF" />
          <circle cx="48.5" cy="56" r="1" fill="#F9A8D4" />
          <circle cx="74.5" cy="56" r="1" fill="#F9A8D4" />
          {config.gender === 'female' && (
            <>
              <path d="M40 49 Q47 45 53 49" fill="none" stroke="#1E1822" strokeWidth="2" strokeLinecap="round" />
              <path d="M67 49 Q73 45 80 49" fill="none" stroke="#1E1822" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* Mouth */}
        <path d="M55 68 Q60 72 65 68" fill="none" stroke="#BE185D" strokeWidth="2" strokeLinecap="round" />

        {/* Front Hair Bangs */}
        {config.hairStyle === 'sakura_bob' && (
          <path d="M32 48 Q34 20 60 20 Q86 20 88 48 Q80 34 70 46 Q60 32 50 46 Q40 34 32 48 Z" fill={hair.hex} />
        )}
        {config.hairStyle === 'twin_tails' && (
          <path d="M33 48 Q35 20 60 20 Q85 20 87 48 Q77 36 66 47 Q60 34 54 47 Q43 36 33 48 Z" fill={hair.hex} />
        )}
        {config.hairStyle === 'long_wave' && (
          <path d="M32 50 Q35 19 60 19 Q85 19 88 50 Q74 32 60 44 Q46 32 32 50 Z" fill={hair.hex} />
        )}
        {config.hairStyle === 'spiky_shonen' && (
          <path d="M30 48 L35 24 L46 32 L58 14 L68 30 L82 18 L89 48 Q76 34 65 44 L58 32 L48 44 Q38 36 30 48 Z" fill={hair.hex} />
        )}
        {config.hairStyle === 'curtain_part' && (
          <path d="M32 50 Q34 20 60 20 Q86 20 88 50 Q74 38 62 48 L60 30 L58 48 Q46 38 32 50 Z" fill={hair.hex} />
        )}
        {config.hairStyle === 'slick_undercut' && (
          <path d="M34 45 Q38 18 62 18 Q84 18 86 45 Q74 30 60 32 Q44 30 34 45 Z" fill={hair.hex} />
        )}

        {/* Accessories */}
        {config.accessory === 'glasses' && (
          <g fill="none" stroke="#1E1822" strokeWidth="2">
            <circle cx="47" cy="54" r="8" />
            <circle cx="73" cy="54" r="8" />
            <line x1="55" y1="54" x2="65" y2="54" />
          </g>
        )}
        {config.accessory === 'cat_ears' && (
          <g>
            <polygon points="34,32 42,12 52,26" fill={hair.hex} stroke={hair.shadow} strokeWidth="1.5" />
            <polygon points="86,32 78,12 68,26" fill={hair.hex} stroke={hair.shadow} strokeWidth="1.5" />
            <polygon points="38,28 42,17 48,25" fill="#FDA4AF" />
            <polygon points="82,28 78,17 72,25" fill="#FDA4AF" />
          </g>
        )}
        {config.accessory === 'headphones' && (
          <g>
            <path d="M31 54 Q31 18 60 18 Q89 18 89 54" fill="none" stroke="#0284C7" strokeWidth="4.5" strokeLinecap="round" />
            <rect x="25" y="46" width="9" height="18" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
            <rect x="86" y="46" width="9" height="18" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          </g>
        )}
        {config.accessory === 'crown' && (
          <polygon points="44,24 50,11 60,20 70,11 76,24" fill="#FBBF24" stroke="#D97706" strokeWidth="1.5" />
        )}
      </svg>
    </div>
  );
};

interface AvatarEditorProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
  onSave: () => Promise<void>;
  saving?: boolean;
}

export const AvatarEditor: React.FC<AvatarEditorProps> = ({ value, onChange, onSave, saving }) => {
  const update = (patch: Partial<AvatarConfig>) => onChange({ ...value, ...patch });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 glass-card rounded-3xl p-6 flex flex-col items-center text-center gap-4">
        <AnimeAvatar config={value} size={148} />
        <div>
          <h3 className="text-base font-bold text-slate-900">Live Character Preview</h3>
          <p className="text-xs text-slate-500 mt-1">
            {value.gender === 'female' ? 'Female' : 'Male'} · {HAIR_STYLES.find((h) => h.id === value.hairStyle)?.label}
          </p>
        </div>
        <div className="flex items-center gap-2 w-full">
          <button
            type="button"
            onClick={() =>
              update({
                gender: 'female',
                hairStyle: 'sakura_bob',
              })
            }
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all min-h-[44px] ${
              value.gender === 'female'
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-sky-50 text-slate-700 hover:bg-sky-100'
            }`}
          >
            Female Base
          </button>
          <button
            type="button"
            onClick={() =>
              update({
                gender: 'male',
                hairStyle: 'spiky_shonen',
              })
            }
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all min-h-[44px] ${
              value.gender === 'male'
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-sky-50 text-slate-700 hover:bg-sky-100'
            }`}
          >
            Male Base
          </button>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="btn-pink-gradient w-full py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-60"
        >
          <Check className="w-4 h-4" />
          {saving ? 'Saving Avatar...' : 'Save Avatar'}
        </button>
      </div>

      <div className="lg:col-span-8 glass-card rounded-3xl p-6 space-y-6">
        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-sky-500" />
            Hair Style
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {HAIR_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => update({ hairStyle: style.id })}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all min-h-[44px] whitespace-nowrap ${
                  value.hairStyle === style.id
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-sky-100 bg-white text-slate-700 hover:border-sky-300'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-3">Hair Color</h4>
          <div className="flex flex-wrap gap-2.5">
            {HAIR_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                onClick={() => update({ hairColor: color.id })}
                className={`inline-flex items-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border min-h-[44px] transition-all ${
                  value.hairColor === color.id
                    ? 'border-sky-500 bg-sky-50 text-sky-800'
                    : 'border-sky-100 bg-white text-slate-700 hover:border-sky-300'
                }`}
              >
                <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} />
                {color.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-3">Outfit & Clothes</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {OUTFITS.map((outfit) => (
              <button
                key={outfit.id}
                type="button"
                onClick={() => update({ outfit: outfit.id })}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all min-h-[44px] inline-flex items-center gap-2 ${
                  value.outfit === outfit.id
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-sky-100 bg-white text-slate-700 hover:border-sky-300'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full border border-slate-200" style={{ backgroundColor: outfit.primary }} />
                <span className="truncate">{outfit.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-3">Accessories</h4>
            <div className="flex flex-wrap gap-2">
              {ACCESSORIES.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => update({ accessory: acc.id })}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border min-h-[40px] transition-all ${
                    value.accessory === acc.id
                      ? 'border-sky-500 bg-sky-50 text-sky-700'
                      : 'border-sky-100 bg-white text-slate-700 hover:border-sky-300'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-500" />
              Backdrop & Frame
            </h4>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {BG_STYLES.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => update({ bgStyle: bg.id })}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border min-h-[36px] ${
                      value.bgStyle === bg.id
                        ? 'border-sky-500 bg-sky-50 text-sky-700'
                        : 'border-sky-100 bg-white text-slate-600'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {FRAME_STYLES.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => update({ frameStyle: frame.id })}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border min-h-[36px] ${
                      value.frameStyle === frame.id
                        ? 'border-sky-500 bg-sky-50 text-sky-700'
                        : 'border-sky-100 bg-white text-slate-600'
                    }`}
                  >
                    {frame.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
