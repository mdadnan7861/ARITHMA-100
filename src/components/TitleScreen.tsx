import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Coins,
  Globe,
  Play,
  Swords,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameScreen, PlayerProgress } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface TitleScreenProps {
  progress: PlayerProgress;
  isSignedIn: boolean;
  isSyncing: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (screen: GameScreen) => void;
  onQuickContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  isSignedIn,
  isSyncing,
  muted,
  onToggleMute,
  onSignIn,
  onSignOut,
  onNavigate,
  onQuickContinue,
}) => {
  const [bgFailed, setBgFailed] = useState(false);

  const totalCleared =
    progress.easyCleared + progress.moderateCleared + progress.difficultCleared;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onQuickContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onQuickContinue]);

  return (
    <div className="relative min-h-screen w-full bg-[#0B1120] text-slate-100 overflow-hidden flex flex-col justify-between">
      {/* Key-art backdrop */}
      {!bgFailed && (
        <img
          src="/src/assets/images/game_title_backdrop_1796455950918.jpg"
          alt="Arithma 100 mechanical slate chamber"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none select-none"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B1120] via-[#0B1120]/88 to-[#0B1120]/25 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-[#0B1120]/60 pointer-events-none" />

      {/* Top HUD Bar */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-10 py-5">
        <button
          onClick={() => onNavigate('PROFILE')}
          className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity"
        >
          <PlayerAvatar avatarId={progress.avatarId} frameId={progress.frameId} size="md" />
          <div>
            <div className="text-sm font-semibold text-white leading-tight">
              {progress.displayName}
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <span>{progress.titleTag}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-amber-400">{progress.coins} Coins</span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMute}
            className="w-10 h-10 rounded-lg bg-[#131C31]/90 border border-slate-700/70 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {isSignedIn ? (
            <button
              onClick={onSignOut}
              className="px-4 py-2 rounded-lg bg-[#131C31]/90 border border-slate-700/70 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
            >
              {isSyncing ? 'Syncing Cloud...' : 'Cloud Synced · Sign Out'}
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Sign In for Cloud Save
            </button>
          )}
        </div>
      </div>

      {/* Main Focal Lockup & Navigation Arena */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
        <div className="max-w-xl">
          {/* Bespoke SVG Title Lockup */}
          <svg
            viewBox="0 0 420 74"
            className="w-72 sm:w-96 h-auto mb-4"
            role="img"
            aria-label="Arithma 100"
          >
            <g fill="none" stroke="#F59E0B" strokeWidth="2.5">
              <polygon points="28,6 50,19 50,45 28,58 6,45 6,19" />
              <line x1="18" y1="32" x2="38" y2="32" stroke="#F8FAFC" />
              <line x1="28" y1="22" x2="28" y2="42" stroke="#F8FAFC" />
            </g>
            <text
              x="66"
              y="44"
              fill="#F8FAFC"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="700"
              fontSize="40"
              letterSpacing="-1"
            >
              ARITHMA
            </text>
            <text
              x="266"
              y="44"
              fill="#F59E0B"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="36"
            >
              100
            </text>
          </svg>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-6">
            Solve 100 precision arithmetic vaults across Easy, Moderate, and Difficult tiers, test your speed in timed quizzes, and duel live challengers worldwide.
          </p>

          <div className="flex items-center gap-4 text-xs text-slate-400 font-mono-tabular mb-8">
            <span>{totalCleared} / 100 Levels Cleared</span>
            <span aria-hidden="true">·</span>
            <span>{progress.totalScore.toLocaleString()} Total Pts</span>
            <span aria-hidden="true">·</span>
            <span>{progress.dailyStreak}d Daily Streak</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={onQuickContinue}
              className="px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base flex items-center gap-2.5 transition-transform active:scale-[0.98] shadow-lg shadow-amber-500/20"
            >
              <Play className="w-5 h-5 fill-current" />
              {totalCleared > 0 ? 'Continue Campaign' : 'Start Campaign'}
            </button>

            <button
              onClick={() => onNavigate('CAMPAIGN_MAP')}
              className="px-5 py-3.5 rounded-xl bg-[#162036]/90 hover:bg-[#1E2B47] border border-slate-700/80 text-white font-semibold text-sm transition-colors"
            >
              Select Level (1–100)
            </button>
          </div>
        </div>

        {/* Mode Selector Panel */}
        <div className="grid grid-cols-2 gap-3 w-full lg:w-[420px] shrink-0">
          <button
            onClick={() => onNavigate('PLAYING_QUIZ')}
            className="bg-[#131C31]/90 hover:bg-[#1A2540] border border-slate-800 hover:border-sky-500/50 rounded-xl p-4 text-left transition-colors"
          >
            <Zap className="w-5 h-5 text-sky-400 mb-2" />
            <div className="font-semibold text-sm text-white">Speed Quiz</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Best: <span className="font-mono-tabular">{progress.bestQuizScore}</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('PLAYING_DAILY')}
            className="bg-[#131C31]/90 hover:bg-[#1A2540] border border-slate-800 hover:border-amber-500/50 rounded-xl p-4 text-left transition-colors"
          >
            <Calendar className="w-5 h-5 text-amber-400 mb-2" />
            <div className="font-semibold text-sm text-white">Daily Vault</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Streak: <span className="font-mono-tabular">{progress.dailyStreak} days</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('ONLINE_ARENA')}
            className="bg-[#131C31]/90 hover:bg-[#1A2540] border border-slate-800 hover:border-emerald-500/50 rounded-xl p-4 text-left transition-colors"
          >
            <Swords className="w-5 h-5 text-emerald-400 mb-2" />
            <div className="font-semibold text-sm text-white">Online Duel</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Rating: <span className="font-mono-tabular">{progress.duelRating}</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('SCOREBOARD')}
            className="bg-[#131C31]/90 hover:bg-[#1A2540] border border-slate-800 hover:border-slate-600 rounded-xl p-4 text-left transition-colors"
          >
            <BarChart3 className="w-5 h-5 text-indigo-400 mb-2" />
            <div className="font-semibold text-sm text-white">Scoreboard</div>
            <div className="text-xs text-slate-400 mt-0.5">All Difficulty Tiers</div>
          </button>

          <button
            onClick={() => onNavigate('LEADERBOARD')}
            className="bg-[#131C31]/90 hover:bg-[#1A2540] border border-slate-800 hover:border-slate-600 rounded-xl p-4 text-left transition-colors"
          >
            <Globe className="w-5 h-5 text-teal-400 mb-2" />
            <div className="font-semibold text-sm text-white">Leaderboards</div>
            <div className="text-xs text-slate-400 mt-0.5">Global Rankings</div>
          </button>

          <button
            onClick={() => onNavigate('PROFILE')}
            className="bg-[#131C31]/90 hover:bg-[#1A2540] border border-slate-800 hover:border-slate-600 rounded-xl p-4 text-left transition-colors"
          >
            <User className="w-5 h-5 text-rose-400 mb-2" />
            <div className="font-semibold text-sm text-white">Profile & Shop</div>
            <div className="text-xs text-slate-400 mt-0.5">Avatars & Cloud Save</div>
          </button>

          <button
            onClick={() => onNavigate('MONETIZATION')}
            className="col-span-2 bg-[#131C31]/90 hover:bg-[#1A2540] border border-amber-500/30 hover:border-amber-400/60 rounded-xl px-4 py-3 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <Coins className="w-5 h-5 text-amber-400" />
              <div className="text-left">
                <div className="font-semibold text-sm text-white">AdMob Studio & Coin Vault</div>
                <div className="text-xs text-slate-400">
                  Earn coins with rewarded ads or configure publisher IDs
                </div>
              </div>
            </div>
            <Award className="w-4 h-4 text-amber-400" />
          </button>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 px-6 sm:px-10 pb-4 text-xs text-slate-500 font-mono-tabular">
        Enter / Space Start Campaign · Click or Press 1–6 Place Tiles · H Hint · Esc Pause
      </div>
    </div>
  );
};
