import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Play, Trophy, XCircle, Zap } from 'lucide-react';
import { generateQuizDeck } from '../engine/quizEngine';
import { Difficulty, QuizQuestion } from '../types/game';
import { soundEngine } from '../utils/sound';

interface QuizArenaProps {
  bestQuizScore: number;
  onFinishQuiz: (score: number, correctCount: number, difficulty: Difficulty | 'mixed') => void;
  onBack: () => void;
}

export const QuizArena: React.FC<QuizArenaProps> = ({
  bestQuizScore,
  onFinishQuiz,
  onBack,
}) => {
  const [phase, setPhase] = useState<'SETUP' | 'PLAYING' | 'SUMMARY'>('SETUP');
  const [difficulty, setDifficulty] = useState<Difficulty | 'mixed'>('moderate');
  const [deck, setDeck] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  const currentQuestion = deck[currentIdx];

  const startQuiz = (diff: Difficulty | 'mixed') => {
    setDifficulty(diff);
    setDeck(generateQuizDeck(diff, 10));
    setCurrentIdx(0);
    setTimeLeft(15);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setSelectedChoice(null);
    setPhase('PLAYING');
  };

  useEffect(() => {
    if (phase !== 'PLAYING' || selectedChoice !== null) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          handleAnswer('__TIMEOUT__');
          return 0;
        }
        if (t <= 4) soundEngine.playTick();
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  });

  const handleAnswer = (choice: string) => {
    if (!currentQuestion || selectedChoice !== null) return;
    setSelectedChoice(choice);

    const isCorrect = choice === currentQuestion.correctAnswer;
    let nextScore = score;
    let nextCorrect = correctCount;

    if (isCorrect) {
      soundEngine.playValidSolve();
      const nextStreak = streak + 1;
      const multiplier = Math.min(4, 1 + Math.floor(nextStreak / 3));
      const base =
        currentQuestion.difficulty === 'difficult'
          ? 150
          : currentQuestion.difficulty === 'moderate'
          ? 110
          : 80;
      const earned = (base + timeLeft * 6) * multiplier;
      nextScore = score + earned;
      nextCorrect = correctCount + 1;
      setScore(nextScore);
      setStreak(nextStreak);
      setCorrectCount(nextCorrect);
    } else {
      soundEngine.playErrorShake();
      setStreak(0);
    }

    setTimeout(() => {
      if (currentIdx + 1 >= deck.length) {
        setPhase('SUMMARY');
        onFinishQuiz(nextScore, nextCorrect, difficulty);
      } else {
        setCurrentIdx((i) => i + 1);
        setTimeLeft(15);
        setSelectedChoice(null);
      }
    }, 950);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8 flex flex-col">
      <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-800/80 mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
              aria-label="Back to title"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">Speed Math Quiz</h1>
              <div className="text-xs text-slate-400 font-mono-tabular">
                Best Score: {bestQuizScore.toLocaleString()}
              </div>
            </div>
          </div>

          {phase === 'PLAYING' && (
            <div className="flex items-center gap-4 font-mono-tabular text-sm">
              <span className="text-amber-400 font-bold">
                {Math.min(4, 1 + Math.floor(streak / 3))}x Combo
              </span>
              <span className="text-white font-bold">{score.toLocaleString()} pts</span>
            </div>
          )}
        </div>

        {phase === 'SETUP' && (
          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-7 space-y-6 my-auto">
            <div>
              <h2 className="font-display text-2xl font-bold text-white mb-2">
                Select Quiz Difficulty
              </h2>
              <p className="text-sm text-slate-400">
                10 rapid-fire mathematical operation challenges: missing operators, solve for X, and multi-step precedence.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { id: 'easy', label: 'Easy Quiz', desc: 'Addition & subtraction · 80 base pts' },
                  { id: 'moderate', label: 'Moderate Quiz', desc: 'Multiplication & division · 110 base pts' },
                  { id: 'difficult', label: 'Difficult Quiz', desc: 'Parentheses & algebra · 150 base pts' },
                  { id: 'mixed', label: 'Mixed Gauntlet', desc: 'Escalating tiers across all 10 rounds' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setDifficulty(opt.id)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    difficulty === opt.id
                      ? 'bg-sky-500/15 border-sky-400 text-white'
                      : 'bg-[#0B1120] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-semibold text-sm">{opt.label}</div>
                  <div className="text-xs text-slate-400 mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>

            <button
              onClick={() => startQuiz(difficulty)}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-5 h-5 fill-current" />
              Start 10-Question Quiz
            </button>
          </div>
        )}

        {phase === 'PLAYING' && currentQuestion && (
          <div className="space-y-6 my-auto">
            <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-400">
              <span>
                Question {currentIdx + 1} / {deck.length} · {currentQuestion.difficulty.toUpperCase()}
              </span>
              <span className={timeLeft <= 4 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                {timeLeft}s remaining
              </span>
            </div>

            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  timeLeft <= 4 ? 'bg-rose-500' : 'bg-sky-400'
                }`}
                style={{ width: `${(timeLeft / 15) * 100}%` }}
              />
            </div>

            <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-8 text-center">
              <div className="text-xs text-sky-400 font-medium mb-3 flex items-center justify-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                {currentQuestion.category === 'missing_op'
                  ? 'Missing Operator'
                  : currentQuestion.category === 'solve_x'
                  ? 'Solve for X'
                  : 'Order of Operations'}
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-white tracking-tight">
                {currentQuestion.prompt}
              </div>
              {selectedChoice !== null && (
                <div className="mt-4 text-xs text-slate-300 font-mono-tabular">
                  {currentQuestion.explanation}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {currentQuestion.choices.map((choice) => {
                const isSelected = selectedChoice === choice;
                const isCorrect = choice === currentQuestion.correctAnswer;
                let btnStyle =
                  'bg-[#131C31] hover:bg-[#1B2742] border-slate-700 text-white';

                if (selectedChoice !== null) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-300';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-500/20 border-rose-400 text-rose-300';
                  } else {
                    btnStyle = 'bg-[#0F172A] border-slate-800 text-slate-500';
                  }
                }

                return (
                  <button
                    key={choice}
                    disabled={selectedChoice !== null}
                    onClick={() => handleAnswer(choice)}
                    className={`min-h-[68px] rounded-xl border font-mono-tabular text-2xl font-bold flex items-center justify-center gap-2 transition-colors ${btnStyle}`}
                  >
                    <span>{choice}</span>
                    {selectedChoice !== null && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    )}
                    {selectedChoice !== null && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'SUMMARY' && (
          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-8 text-center space-y-6 my-auto">
            <div className="w-16 h-16 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold text-white">Quiz Complete</h2>
              <p className="text-sm text-slate-400 mt-1">
                Accuracy: {correctCount} / {deck.length} · Coins Earned: +{correctCount * 4}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-[#0B1120] border border-slate-800 rounded-xl p-5 font-mono-tabular">
              <div>
                <div className="text-xs text-slate-400">Final Score</div>
                <div className="text-2xl font-bold text-amber-400">{score.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">All-Time Best</div>
                <div className="text-2xl font-bold text-white">
                  {Math.max(bestQuizScore, score).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onBack}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm"
              >
                Back to Menu
              </button>
              <button
                onClick={() => startQuiz(difficulty)}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
              >
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
