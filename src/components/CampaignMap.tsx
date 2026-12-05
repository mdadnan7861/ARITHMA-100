import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Star } from 'lucide-react';
import { ALL_LEVELS } from '../engine/puzzleGenerator';
import { Difficulty, PlayerProgress } from '../types/game';

interface CampaignMapProps {
  progress: PlayerProgress;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

const TIER_INFO: Record<
  Difficulty,
  { label: string; range: string; startId: number; endId: number; accent: string; desc: string }
> = {
  easy: {
    label: 'Easy',
    range: 'Levels 1–35',
    startId: 1,
    endId: 35,
    accent: 'text-emerald-400 border-emerald-500/40',
    desc: 'Addition & subtraction vaults with 2–3 slots.',
  },
  moderate: {
    label: 'Moderate',
    range: 'Levels 36–70',
    startId: 36,
    endId: 70,
    accent: 'text-sky-400 border-sky-500/40',
    desc: 'Multiplication, division, order of operations & dual equations.',
  },
  difficult: {
    label: 'Difficult',
    range: 'Levels 71–100',
    startId: 71,
    endId: 100,
    accent: 'text-rose-400 border-rose-500/40',
    desc: 'Parentheses, cross-linked slots & chained division axioms.',
  },
};

export const CampaignMap: React.FC<CampaignMapProps> = ({
  progress,
  onSelectLevel,
  onBack,
}) => {
  const [activeTier, setActiveTier] = useState<Difficulty>('easy');

  const tierLevels = ALL_LEVELS.filter((l) => l.difficulty === activeTier);
  const info = TIER_INFO[activeTier];

  const isUnlocked = (levelId: number): boolean => {
    // First level of every tier is unlocked so players can test any difficulty anytime
    if (levelId === 1 || levelId === 36 || levelId === 71) return true;
    return Boolean(progress.completedLevels[String(levelId - 1)]);
  };

  const totalStars = Object.values(progress.completedLevels).reduce(
    (sum, rec) => sum + (rec.stars || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800/80 mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
              aria-label="Back to title"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                100-Vault Campaign
              </h1>
              <div className="text-xs text-slate-400 font-mono-tabular mt-0.5">
                {progress.easyCleared + progress.moderateCleared + progress.difficultCleared} / 100 Cleared · {totalStars} / 300 Stars
              </div>
            </div>
          </div>

          {/* Segmented Tier Switcher */}
          <div className="flex items-center gap-1 p-1 bg-[#131C31] border border-slate-800 rounded-xl">
            {(['easy', 'moderate', 'difficult'] as Difficulty[]).map((tier) => {
              const t = TIER_INFO[tier];
              const cleared =
                tier === 'easy'
                  ? `${progress.easyCleared}/35`
                  : tier === 'moderate'
                  ? `${progress.moderateCleared}/35`
                  : `${progress.difficultCleared}/30`;
              return (
                <button
                  key={tier}
                  onClick={() => setActiveTier(tier)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTier === tier
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label} ({cleared})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between mb-6 text-sm text-slate-400">
          <span>
            <strong className="text-white">{info.label} Tier</strong> · {info.range} · {info.desc}
          </span>
        </div>

        {/* Responsive Level Grid (>= 48px targets) */}
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-3">
          {tierLevels.map((lvl) => {
            const rec = progress.completedLevels[String(lvl.id)];
            const unlocked = isUnlocked(lvl.id);

            return (
              <button
                key={lvl.id}
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.id)}
                className={`min-h-[84px] rounded-xl border p-3 flex flex-col items-center justify-between transition-transform ${
                  rec
                    ? 'bg-[#16223A] border-emerald-500/40 hover:border-emerald-400 active:scale-[0.98]'
                    : unlocked
                    ? 'bg-[#131C31] border-slate-700 hover:border-amber-400 active:scale-[0.98]'
                    : 'bg-[#0E1526] border-slate-800/70 opacity-55 cursor-not-allowed'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[11px] font-mono-tabular">
                  <span className={unlocked ? 'text-slate-400' : 'text-slate-600'}>
                    #{lvl.id}
                  </span>
                  {rec ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5 text-slate-600" />
                  ) : null}
                </div>

                <div className="font-mono-tabular text-xl font-bold text-white my-0.5">
                  {lvl.id}
                </div>

                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        rec && rec.stars >= s
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
