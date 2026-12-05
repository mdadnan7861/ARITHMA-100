import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Play, Trophy } from 'lucide-react';
import { getDailyPuzzleSet } from '../engine/puzzleGenerator';
import { fetchDailyLeaderboard, getTodayDateKey } from '../services/cloudSave';
import { DailyCompletionRecord, PlayerProgress } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { PuzzleBoard } from './PuzzleBoard';

interface DailyChallengeViewProps {
  progress: PlayerProgress;
  isSignedIn: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onUseHint: () => boolean;
  onWatchAdForHint: () => void;
  onCompleteDaily: (dateKey: string, score: number, timeMs: number, moves: number) => void;
  onBack: () => void;
}

export const DailyChallengeView: React.FC<DailyChallengeViewProps> = ({
  progress,
  isSignedIn,
  muted,
  onToggleMute,
  onUseHint,
  onWatchAdForHint,
  onCompleteDaily,
  onBack,
}) => {
  const dateKey = useMemo(() => getTodayDateKey(), []);
  const stages = useMemo(() => getDailyPuzzleSet(dateKey), [dateKey]);
  const alreadyCompleted = progress.lastDailyDate === dateKey;

  const [stageIdx, setStageIdx] = useState<number | null>(null);
  const [accScore, setAccScore] = useState(0);
  const [accTimeSec, setAccTimeSec] = useState(0);
  const [accMoves, setAccMoves] = useState(0);
  const [dailyFinished, setDailyFinished] = useState(false);
  const [dailyRankings, setDailyRankings] = useState<DailyCompletionRecord[]>([]);
  const [loadingRanks, setLoadingRanks] = useState(false);

  useEffect(() => {
    if (!isSignedIn) return;
    setLoadingRanks(true);
    fetchDailyLeaderboard(dateKey)
      .then((rows) => setDailyRankings(rows))
      .catch(() => {})
      .finally(() => setLoadingRanks(false));
  }, [dateKey, isSignedIn, dailyFinished]);

  if (stageIdx !== null && stageIdx < stages.length) {
    const activeStage = stages[stageIdx];
    return (
      <PuzzleBoard
        level={activeStage}
        modeLabel={`Daily Vault (${dateKey}) · Stage ${stageIdx + 1}/3`}
        hintsRemaining={progress.hintsRemaining}
        muted={muted}
        onToggleMute={onToggleMute}
        onUseHint={onUseHint}
        onWatchAdForHint={onWatchAdForHint}
        onComplete={(res) => {
          const nextScore = accScore + res.score;
          const nextTime = accTimeSec + res.timeSec;
          const nextMoves = accMoves + res.moves;
          setAccScore(nextScore);
          setAccTimeSec(nextTime);
          setAccMoves(nextMoves);

          if (stageIdx + 1 >= stages.length) {
            setDailyFinished(true);
            setStageIdx(null);
            onCompleteDaily(dateKey, nextScore, nextTime * 1000, nextMoves);
          }
        }}
        onNextLevel={() => {
          if (stageIdx + 1 < stages.length) {
            setStageIdx(stageIdx + 1);
          } else {
            setStageIdx(null);
          }
        }}
        onExit={() => setStageIdx(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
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
                Daily Vault Challenge
              </h1>
              <div className="text-xs text-slate-400 font-mono-tabular">
                {dateKey} · Current Streak: {progress.dailyStreak} days
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
              <Calendar className="w-4 h-4" />
              <span>3-Stage Daily Gauntlet</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              {alreadyCompleted || dailyFinished
                ? "Today's Daily Vault Completed"
                : 'Solve Easy, Moderate & Difficult in One Run'}
            </h2>
            <p className="text-sm text-slate-400 max-w-lg">
              {alreadyCompleted || dailyFinished
                ? 'Your daily streak is secured. Check your global standing below and return tomorrow for a fresh seed.'
                : 'Complete all three stages consecutively to extend your daily streak, earn +60 bonus Coins, and post your score to today’s leaderboard.'}
            </p>
          </div>

          {alreadyCompleted || dailyFinished ? (
            <div className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold text-sm flex items-center gap-2 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
              Completed Today
            </div>
          ) : (
            <button
              onClick={() => {
                setAccScore(0);
                setAccTimeSec(0);
                setAccMoves(0);
                setStageIdx(0);
              }}
              className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2 shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Daily Run
            </button>
          )}
        </div>

        {/* Daily Rankings */}
        <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-white font-semibold">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Today’s Global Standings</span>
            </div>
            <span className="text-xs text-slate-400 font-mono-tabular">{dateKey}</span>
          </div>

          {!isSignedIn ? (
            <div className="py-8 text-center text-sm text-slate-400">
              Sign in with Google on the Title Screen to submit and view global daily rankings.
            </div>
          ) : loadingRanks ? (
            <div className="py-8 text-center text-sm text-slate-400">Loading daily rankings...</div>
          ) : dailyRankings.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No daily submissions recorded yet today. Be the first on the board!
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {dailyRankings.map((row, idx) => (
                <div key={row.uid} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-mono-tabular text-sm text-slate-400">
                      #{idx + 1}
                    </span>
                    <PlayerAvatar avatarId={row.avatarId} size="sm" />
                    <span className="text-sm font-medium text-white">{row.displayName}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono-tabular text-xs">
                    <span className="text-slate-400">{Math.round(row.timeMs / 1000)}s</span>
                    <span className="text-amber-400 font-bold text-sm">{row.score} pts</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
