import React, { useMemo, useState } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { ALL_LEVELS } from '../engine/puzzleGenerator';
import { Difficulty, PlayerProgress } from '../types/game';

interface ScoreboardViewProps {
  progress: PlayerProgress;
  onPlayLevel: (levelId: number) => void;
  onBack: () => void;
}

export const ScoreboardView: React.FC<ScoreboardViewProps> = ({
  progress,
  onPlayLevel,
  onBack,
}) => {
  const [filter, setFilter] = useState<'all' | Difficulty>('all');

  const statsByTier = useMemo(() => {
    const calc = (minId: number, maxId: number, total: number) => {
      let cleared = 0;
      let stars = 0;
      let score = 0;
      for (let id = minId; id <= maxId; id++) {
        const rec = progress.completedLevels[String(id)];
        if (rec) {
          cleared++;
          stars += rec.stars;
          score += rec.bestScore;
        }
      }
      return { cleared, total, stars, maxStars: total * 3, score };
    };
    return {
      easy: calc(1, 35, 35),
      moderate: calc(36, 70, 35),
      difficult: calc(71, 100, 30),
    };
  }, [progress.completedLevels]);

  const completedRows = useMemo(() => {
    return ALL_LEVELS.filter((lvl) => {
      if (filter !== 'all' && lvl.difficulty !== filter) return false;
      return Boolean(progress.completedLevels[String(lvl.id)]);
    }).map((lvl) => ({
      level: lvl,
      record: progress.completedLevels[String(lvl.id)],
    }));
  }, [filter, progress.completedLevels]);

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-5xl mx-auto space-y-8">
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
                Progress Scoreboard
              </h1>
              <div className="text-xs text-slate-400 font-mono-tabular">
                Cumulative Score: {progress.totalScore.toLocaleString()} · Quiz Best: {progress.bestQuizScore.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Difficulty Tier Progress Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(
            [
              { key: 'easy', label: 'Easy (1–35)', color: 'bg-emerald-500', text: 'text-emerald-400', data: statsByTier.easy },
              { key: 'moderate', label: 'Moderate (36–70)', color: 'bg-sky-500', text: 'text-sky-400', data: statsByTier.moderate },
              { key: 'difficult', label: 'Difficult (71–100)', color: 'bg-rose-500', text: 'text-rose-400', data: statsByTier.difficult },
            ] as const
          ).map((tier) => {
            const pct = Math.round((tier.data.cleared / tier.data.total) * 100);
            return (
              <div key={tier.key} className="bg-[#131C31] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${tier.text}`}>{tier.label}</span>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {tier.data.cleared}/{tier.data.total} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-[#0B1120] rounded-full overflow-hidden">
                  <div className={`h-full ${tier.color}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between font-mono-tabular text-xs text-slate-300 pt-1">
                  <span>
                    {tier.data.stars} / {tier.data.maxStars} Stars
                  </span>
                  <span className="text-white font-semibold">
                    {tier.data.score.toLocaleString()} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quiz, Daily & Online Duel Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-tabular">
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Quizzes Completed</div>
            <div className="text-2xl font-bold text-white mt-1">{progress.quizPlayed}</div>
          </div>
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Best Quiz Score</div>
            <div className="text-2xl font-bold text-sky-400 mt-1">
              {progress.bestQuizScore.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Daily Streak</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{progress.dailyStreak}d</div>
          </div>
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Online Duel Rating</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {progress.duelRating}
            </div>
          </div>
        </div>

        {/* Per-Level Records Table */}
        <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-lg font-bold text-white">
              Solved Level Records
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-lg">
              {(['all', 'easy', 'moderate', 'difficult'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                    filter === f ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {completedRows.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No levels solved in this filter yet. Jump into the campaign to record your first high score.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="pb-3 font-medium">Level</th>
                    <th className="pb-3 font-medium">Difficulty</th>
                    <th className="pb-3 font-medium">Stars</th>
                    <th className="pb-3 font-medium text-right">Best Moves</th>
                    <th className="pb-3 font-medium text-right">Best Time</th>
                    <th className="pb-3 font-medium text-right">Best Score</th>
                    <th className="pb-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono-tabular">
                  {completedRows.map(({ level, record }) => (
                    <tr key={level.id} className="hover:bg-[#17223B]/50">
                      <td className="py-3 font-sans font-medium text-white">
                        #{level.id} · {level.title}
                      </td>
                      <td className="py-3 font-sans capitalize text-xs text-slate-300">
                        {level.difficulty}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                record.stars >= s
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-right text-slate-300">{record.bestMoves}</td>
                      <td className="py-3 text-right text-slate-300">{record.bestTimeSec}s</td>
                      <td className="py-3 text-right text-amber-400 font-semibold">
                        {record.bestScore}
                      </td>
                      <td className="py-3 text-right font-sans">
                        <button
                          onClick={() => onPlayLevel(level.id)}
                          className="text-xs text-sky-400 hover:text-sky-300 font-medium"
                        >
                          Replay
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
