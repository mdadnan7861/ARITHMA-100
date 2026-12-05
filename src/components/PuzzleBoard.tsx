import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  checkPuzzleSolved,
  evaluateTokens,
  getMaxSlotIndex,
} from '../engine/puzzleGenerator';
import { PuzzleLevel } from '../types/game';
import { soundEngine } from '../utils/sound';

interface PuzzleBoardProps {
  level: PuzzleLevel;
  modeLabel: string;
  hintsRemaining: number;
  muted: boolean;
  onToggleMute: () => void;
  onUseHint: () => boolean;
  onWatchAdForHint: () => void;
  onWatchAdDoubleCoins?: (bonusCoins: number) => void;
  onComplete: (result: {
    levelId: number;
    score: number;
    stars: 1 | 2 | 3;
    moves: number;
    timeSec: number;
    coinsEarned: number;
  }) => void;
  onNextLevel?: () => void;
  onExit: () => void;
}

export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({
  level,
  modeLabel,
  hintsRemaining,
  muted,
  onToggleMute,
  onUseHint,
  onWatchAdForHint,
  onWatchAdDoubleCoins,
  onComplete,
  onNextLevel,
  onExit,
}) => {
  const slotCount = useMemo(() => getMaxSlotIndex(level) + 1, [level]);

  // Each slot holds the trayIndex of the placed tray tile (or null)
  const [slotToTrayIdx, setSlotToTrayIdx] = useState<(number | null)[]>(() =>
    Array(slotCount).fill(null)
  );
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [shake, setShake] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [victory, setVictory] = useState<{
    score: number;
    stars: 1 | 2 | 3;
    coinsEarned: number;
    doubled: boolean;
  } | null>(null);

  // Reset board cleanly whenever level changes
  useEffect(() => {
    setSlotToTrayIdx(Array(slotCount).fill(null));
    setActiveSlot(0);
    setMoves(0);
    setElapsedSec(0);
    setIsPaused(false);
    setShake(false);
    setErrorMsg(null);
    setVictory(null);
  }, [level.id, slotCount]);

  // 1-second timer
  useEffect(() => {
    if (isPaused || victory) return;
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isPaused, victory]);

  const slotValues: (number | null)[] = useMemo(
    () =>
      slotToTrayIdx.map((tIdx) =>
        tIdx === null ? null : level.trayNumbers[tIdx] ?? null
      ),
    [slotToTrayIdx, level.trayNumbers]
  );

  const usedTrayIndices = useMemo(() => {
    const set = new Set<number>();
    slotToTrayIdx.forEach((tIdx) => {
      if (tIdx !== null) set.add(tIdx);
    });
    return set;
  }, [slotToTrayIdx]);

  const allSlotsFilled = slotValues.every((v) => v !== null);

  const handlePlaceTrayTile = useCallback(
    (trayIdx: number) => {
      if (isPaused || victory) return;
      if (usedTrayIndices.has(trayIdx)) {
        // Clicking an already placed tile removes it back to tray
        const existingSlot = slotToTrayIdx.indexOf(trayIdx);
        if (existingSlot !== -1) {
          soundEngine.playTilePick();
          const next = [...slotToTrayIdx];
          next[existingSlot] = null;
          setSlotToTrayIdx(next);
          setActiveSlot(existingSlot);
          setErrorMsg(null);
        }
        return;
      }

      soundEngine.playTilePlace();
      const targetSlot =
        slotToTrayIdx[activeSlot] === null
          ? activeSlot
          : slotToTrayIdx.findIndex((s) => s === null);

      const finalSlot = targetSlot === -1 ? activeSlot : targetSlot;
      const next = [...slotToTrayIdx];
      next[finalSlot] = trayIdx;
      setSlotToTrayIdx(next);
      setMoves((m) => m + 1);
      setErrorMsg(null);

      // Advance focus to next empty slot
      const nextEmpty = next.findIndex((s, idx) => s === null && idx !== finalSlot);
      if (nextEmpty !== -1) {
        setActiveSlot(nextEmpty);
      }
    },
    [activeSlot, isPaused, slotToTrayIdx, usedTrayIndices, victory]
  );

  const handleClearSlot = useCallback(
    (slotIdx: number) => {
      if (isPaused || victory) return;
      if (slotToTrayIdx[slotIdx] !== null) {
        soundEngine.playTilePick();
        const next = [...slotToTrayIdx];
        next[slotIdx] = null;
        setSlotToTrayIdx(next);
      }
      setActiveSlot(slotIdx);
      setErrorMsg(null);
    },
    [isPaused, slotToTrayIdx, victory]
  );

  const handleResetBoard = useCallback(() => {
    soundEngine.playTilePick();
    setSlotToTrayIdx(Array(slotCount).fill(null));
    setActiveSlot(0);
    setErrorMsg(null);
  }, [slotCount]);

  const handleVerify = useCallback(() => {
    if (isPaused || victory) return;
    if (!allSlotsFilled) {
      setErrorMsg('Fill every equation slot before verifying.');
      setShake(true);
      soundEngine.playErrorShake();
      setTimeout(() => setShake(false), 240);
      return;
    }

    if (checkPuzzleSolved(level, slotValues)) {
      soundEngine.playValidSolve();
      const timeBonus = Math.max(0, 90 - elapsedSec * 2);
      const efficiencyPenalty = Math.max(0, (moves - level.parMoves) * 15);
      const score = Math.max(50, level.basePoints + timeBonus - efficiencyPenalty);
      const stars: 1 | 2 | 3 =
        moves <= level.parMoves + 1 && elapsedSec <= 45
          ? 3
          : moves <= level.parMoves + 4
          ? 2
          : 1;
      const coinsEarned = stars * 10 + (level.difficulty === 'difficult' ? 15 : level.difficulty === 'moderate' ? 8 : 5);

      setVictory({ score, stars, coinsEarned, doubled: false });
      onComplete({
        levelId: level.id,
        score,
        stars,
        moves,
        timeSec: Math.max(1, elapsedSec),
        coinsEarned,
      });
    } else {
      soundEngine.playErrorShake();
      setErrorMsg('Equation balance does not match target. Adjust tiles and retry.');
      setShake(true);
      setTimeout(() => setShake(false), 240);
    }
  }, [allSlotsFilled, elapsedSec, isPaused, level, moves, onComplete, slotValues, victory]);

  const handleHint = useCallback(() => {
    if (isPaused || victory) return;
    // Find first empty or incorrect slot
    let targetSlot = -1;
    for (let i = 0; i < slotCount; i++) {
      if (slotValues[i] !== level.solution[i]) {
        targetSlot = i;
        break;
      }
    }
    if (targetSlot === -1) return;

    if (!onUseHint()) {
      onWatchAdForHint();
      return;
    }

    const neededVal = level.solution[targetSlot];
    // Find a tray index matching neededVal that isn't already locked into another correct slot
    const candidateTrayIdx = level.trayNumbers.findIndex((val, idx) => {
      if (val !== neededVal) return false;
      const placedAt = slotToTrayIdx.indexOf(idx);
      if (placedAt === -1) return true;
      return slotValues[placedAt] !== level.solution[placedAt];
    });

    if (candidateTrayIdx !== -1) {
      soundEngine.playHintChime();
      const next = [...slotToTrayIdx];
      const oldSlot = next.indexOf(candidateTrayIdx);
      if (oldSlot !== -1) next[oldSlot] = null;
      next[targetSlot] = candidateTrayIdx;
      setSlotToTrayIdx(next);
      setMoves((m) => m + 1);
      setErrorMsg(null);
    }
  }, [
    isPaused,
    level.solution,
    level.trayNumbers,
    onUseHint,
    onWatchAdForHint,
    slotCount,
    slotToTrayIdx,
    slotValues,
    victory,
  ]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!victory) setIsPaused((p) => !p);
        return;
      }
      if (isPaused || victory) return;

      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (idx < level.trayNumbers.length) {
          handlePlaceTrayTile(idx);
        }
      } else if (e.key === 'Backspace') {
        handleClearSlot(activeSlot);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleVerify();
      } else if (e.key.toLowerCase() === 'h') {
        handleHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSlot,
    handleClearSlot,
    handleHint,
    handlePlaceTrayTile,
    handleVerify,
    isPaused,
    level.trayNumbers.length,
    victory,
  ]);

  const diffLabel =
    level.difficulty === 'easy'
      ? 'Easy'
      : level.difficulty === 'moderate'
      ? 'Moderate'
      : 'Difficult';

  const diffColor =
    level.difficulty === 'easy'
      ? 'text-emerald-400'
      : level.difficulty === 'moderate'
      ? 'text-sky-400'
      : 'text-rose-400';

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col justify-between">
      {/* Unobtrusive Top HUD */}
      <header className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="w-10 h-10 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            aria-label="Exit level"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span>{modeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${diffColor}`}>{diffLabel}</span>
            </div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              {level.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-5 font-mono-tabular text-sm">
          <div className="hidden sm:block text-slate-300">
            Moves: <span className="text-white font-semibold">{moves}</span>
            <span className="text-slate-500">/{level.parMoves}</span>
          </div>
          <div className="text-slate-300">
            {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
            {String(elapsedSec % 60).padStart(2, '0')}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleMute}
              className="w-9 h-9 rounded-lg bg-[#131C31] border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
              aria-label="Toggle mute"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setIsPaused(true)}
              className="w-9 h-9 rounded-lg bg-[#131C31] border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
              aria-label="Pause game"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Open Playfield (>= 85% unobstructed) */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className={`w-full max-w-2xl space-y-6 ${shake ? 'animate-shake' : ''}`}>
          {/* Equations Canvas */}
          <div className="space-y-4">
            {level.equations.map((eq, eqIdx) => {
              const liveVal = evaluateTokens(eq.tokens, slotValues);
              const isRowMatch = liveVal !== null && liveVal === eq.target;

              return (
                <div
                  key={eqIdx}
                  className={`bg-[#131C31] border rounded-2xl p-5 sm:p-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4 transition-colors ${
                    isRowMatch ? 'border-emerald-500/50' : 'border-slate-800'
                  }`}
                >
                  {eq.tokens.map((tok, tIdx) => {
                    if (tok.kind === 'slot') {
                      const val = slotValues[tok.slotIndex];
                      const isFocused = activeSlot === tok.slotIndex;
                      return (
                        <button
                          key={tIdx}
                          onClick={() => handleClearSlot(tok.slotIndex)}
                          className={`min-w-[56px] h-[56px] px-3 rounded-xl font-mono-tabular text-2xl font-bold flex items-center justify-center transition-transform active:scale-95 ${
                            val !== null
                              ? 'bg-slate-100 text-slate-950 shadow-md border-2 border-white'
                              : isFocused
                              ? 'bg-[#0B1120] text-amber-400 border-2 border-amber-400'
                              : 'bg-[#0B1120] text-slate-500 border-2 border-dashed border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {val !== null ? val : '?'}
                        </button>
                      );
                    }
                    if (tok.kind === 'op') {
                      return (
                        <span
                          key={tIdx}
                          className="w-10 h-10 rounded-lg bg-[#1C2844] text-amber-400 font-mono-tabular text-xl font-bold flex items-center justify-center"
                        >
                          {tok.value}
                        </span>
                      );
                    }
                    if (tok.kind === 'paren') {
                      return (
                        <span
                          key={tIdx}
                          className="font-mono-tabular text-3xl font-bold text-slate-400"
                        >
                          {tok.value}
                        </span>
                      );
                    }
                    if (tok.kind === 'equals') {
                      return (
                        <span
                          key={tIdx}
                          className="font-mono-tabular text-2xl font-bold text-slate-400 mx-1"
                        >
                          =
                        </span>
                      );
                    }
                    return (
                      <span
                        key={tIdx}
                        className="font-mono-tabular text-2xl font-bold text-white"
                      >
                        {tok.value}
                      </span>
                    );
                  })}

                  {/* Target Box */}
                  <div
                    className={`min-w-[64px] h-[56px] px-4 rounded-xl font-mono-tabular text-2xl font-bold flex items-center justify-center border ${
                      isRowMatch
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#0B1120] border-slate-700 text-amber-400'
                    }`}
                  >
                    {eq.target}
                  </div>

                  {/* Live Computed Evaluation Readout */}
                  <div className="w-full text-center text-xs font-mono-tabular text-slate-400 mt-1">
                    Current evaluation:{' '}
                    <span className={isRowMatch ? 'text-emerald-400 font-semibold' : 'text-slate-300'}>
                      {liveVal !== null ? liveVal : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Feedback message */}
          <div className="h-5 text-center text-xs font-medium text-rose-400">
            {errorMsg || ''}
          </div>

          {/* Number Tile Tray */}
          <div className="bg-[#11192C] border border-slate-800/80 rounded-2xl p-5">
            <div className="text-xs text-slate-400 text-center mb-4">
              Select a number tile to place into the highlighted slot (or press keys 1–{level.trayNumbers.length})
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {level.trayNumbers.map((num, idx) => {
                const isUsed = usedTrayIndices.has(idx);
                return (
                  <button
                    key={idx}
                    onClick={() => handlePlaceTrayTile(idx)}
                    className={`relative min-w-[60px] h-[60px] px-4 rounded-xl font-mono-tabular text-2xl font-bold transition-all active:scale-95 ${
                      isUsed
                        ? 'bg-[#0B1120] text-slate-600 border border-slate-800'
                        : 'bg-[#1D2A46] hover:bg-[#26375B] text-white border border-slate-600 hover:border-amber-400 shadow-sm'
                    }`}
                  >
                    {num}
                    <span className="absolute top-1 left-1.5 text-[10px] text-slate-500 font-normal">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetBoard}
                className="px-4 py-2.5 rounded-xl bg-[#131C31] hover:bg-[#1B2742] border border-slate-800 text-sm font-medium text-slate-300 flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
              <button
                onClick={handleHint}
                className="px-4 py-2.5 rounded-xl bg-[#131C31] hover:bg-[#1B2742] border border-amber-500/40 text-sm font-medium text-amber-300 flex items-center gap-2 transition-colors"
              >
                <Lightbulb className="w-4 h-4" />
                {hintsRemaining > 0 ? `Hint (${hintsRemaining})` : 'Free Hint (Ad)'}
              </button>
            </div>

            <button
              onClick={handleVerify}
              className="px-7 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-2 transition-transform active:scale-[0.98]"
            >
              <Check className="w-4 h-4" />
              Verify Equation
            </button>
          </div>
        </div>
      </main>

      {/* Pause Modal */}
      {isPaused && !victory && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#131C31] border border-slate-700 rounded-2xl p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Game Paused</h2>
            <p className="text-sm text-slate-400">
              {modeLabel} · {level.title}
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                onClick={() => setIsPaused(false)}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                onClick={() => {
                  handleResetBoard();
                  setIsPaused(false);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium"
              >
                Restart Level
              </button>
              <button
                onClick={onExit}
                className="w-full py-2.5 rounded-xl bg-transparent hover:bg-slate-800/60 text-slate-300 text-sm font-medium"
              >
                Return to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {victory && (
        <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#131C31] border border-emerald-500/40 rounded-2xl p-7 text-center space-y-5 shadow-2xl">
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 ${
                    victory.stars >= s
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold text-white">Vault Solved</h2>
              <p className="text-sm text-slate-400 mt-1">{level.title}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-[#0B1120] border border-slate-800 rounded-xl p-4 font-mono-tabular">
              <div>
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="text-lg font-bold text-white">+{victory.score}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Time</div>
                <div className="text-lg font-bold text-white">{elapsedSec}s</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Coins</div>
                <div className="text-lg font-bold text-amber-400">
                  +{victory.doubled ? victory.coinsEarned * 2 : victory.coinsEarned}
                </div>
              </div>
            </div>

            {onWatchAdDoubleCoins && !victory.doubled && (
              <button
                onClick={() => {
                  onWatchAdDoubleCoins(victory.coinsEarned);
                  setVictory((v) => (v ? { ...v, doubled: true } : null));
                }}
                className="w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Coins className="w-4 h-4" />
                Watch Ad to Double Coins (+{victory.coinsEarned} Extra)
              </button>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={onExit}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors"
              >
                Campaign Map
              </button>
              {onNextLevel && (
                <button
                  onClick={onNextLevel}
                  className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors"
                >
                  Next Level
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
