import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Globe, RefreshCw, Trophy } from 'lucide-react';
import { fetchGlobalLeaderboard } from '../services/cloudSave';
import { LeaderboardEntry } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface LeaderboardViewProps {
  currentUid: string;
  isSignedIn: boolean;
  onSignIn: () => void;
  onBack: () => void;
}

type SortMetric = 'totalScore' | 'duelRating' | 'bestQuizScore' | 'levelsCleared';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  currentUid,
  isSignedIn,
  onSignIn,
  onBack,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<SortMetric>('totalScore');

  const loadData = () => {
    if (!isSignedIn) return;
    setLoading(true);
    fetchGlobalLeaderboard()
      .then((rows) => setEntries(rows))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn]);

  const sorted = useMemo(() => {
    return [...entries].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [entries, sortBy]);

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Global Leaderboards
              </h1>
              <div className="text-xs text-slate-400">
                Cross-device verified player standings powered by Cloud Firestore
              </div>
            </div>
          </div>

          {isSignedIn && (
            <button
              onClick={loadData}
              className="px-4 py-2 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-200 flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>

        {!isSignedIn ? (
          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-10 text-center space-y-4">
            <Globe className="w-10 h-10 text-sky-400 mx-auto" />
            <h2 className="font-display text-xl font-bold text-white">
              Sign In to View & Compete Globally
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Connect your Google account to sync your 100-level campaign progress across devices and appear on the global leaderboards.
            </p>
            <button
              onClick={onSignIn}
              className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-white text-slate-950 font-bold text-sm"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#131C31] border border-slate-800 rounded-xl w-fit">
              {(
                [
                  { id: 'totalScore', label: 'Total Score' },
                  { id: 'levelsCleared', label: 'Levels Cleared' },
                  { id: 'bestQuizScore', label: 'Quiz High Score' },
                  { id: 'duelRating', label: 'Duel Rating' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSortBy(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    sortBy === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="bg-[#131C31] border border-slate-800 rounded-2xl overflow-hidden">
              {loading ? (
                <div className="py-14 text-center text-sm text-slate-400">
                  Loading global standings...
                </div>
              ) : sorted.length === 0 ? (
                <div className="py-14 text-center text-sm text-slate-400">
                  No entries found yet. Play a level or quiz to publish your score!
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {sorted.map((entry, idx) => {
                    const isMe = entry.uid === currentUid;
                    return (
                      <div
                        key={entry.uid}
                        className={`px-5 py-4 flex items-center justify-between gap-4 ${
                          isMe ? 'bg-amber-500/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-7 font-mono-tabular text-sm font-bold text-slate-400 shrink-0">
                            {idx === 0 ? (
                              <Trophy className="w-5 h-5 text-amber-400" />
                            ) : (
                              `#${idx + 1}`
                            )}
                          </div>
                          <PlayerAvatar
                            avatarId={entry.avatarId}
                            frameId={entry.frameId}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-white truncate">
                              {entry.displayName} {isMe ? '(You)' : ''}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {entry.titleTag} · {entry.levelsCleared}/100 Levels
                            </div>
                          </div>
                        </div>

                        <div className="font-mono-tabular text-right shrink-0">
                          <div className="text-base font-bold text-amber-400">
                            {entry[sortBy].toLocaleString()}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {sortBy === 'duelRating'
                              ? `${entry.duelWins} wins`
                              : sortBy === 'levelsCleared'
                              ? 'vaults'
                              : 'pts'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
