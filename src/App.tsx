import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';
import {
  AdMobAdaptiveBanner,
  AdMobInterstitialModal,
  AdMobRewardedModal,
  MonetizationConsole,
} from './components/AdMobWidgets';
import { CampaignMap } from './components/CampaignMap';
import { DailyChallengeView } from './components/DailyChallengeView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeaderboardView } from './components/LeaderboardView';
import { OnlineArena } from './components/OnlineArena';
import { ProfileView } from './components/ProfileView';
import { PuzzleBoard } from './components/PuzzleBoard';
import { QuizArena } from './components/QuizArena';
import { ScoreboardView } from './components/ScoreboardView';
import { TitleScreen } from './components/TitleScreen';
import { getLevel } from './engine/puzzleGenerator';
import { auth, googleProvider, testConnection } from './firebase';
import {
  loadCloudProgress,
  loadLocalProgress,
  mergeProgress,
  recalculateProgressStats,
  saveCloudProgress,
  saveLocalProgress,
  submitDailyCompletion,
} from './services/cloudSave';
import { Difficulty, GameScreen, PlayerProgress } from './types/game';
import { soundEngine } from './utils/sound';

function AppInner() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [progress, setProgress] = useState<PlayerProgress>(() =>
    recalculateProgressStats(loadLocalProgress())
  );

  const [user, setUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const cloudCreatedAtRef = useRef<Timestamp | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [muted, setMuted] = useState(false);
  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    label: string;
    onReward: () => void;
  }>({
    open: false,
    label: '+35 Coins & +1 Hint',
    onReward: () => {},
  });
  const [interstitialOpen, setInterstitialOpen] = useState(false);
  const solvedCountThisSessionRef = useRef(0);

  // Startup Firestore connectivity test
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener & cross-device Cloud Save merge
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        cloudCreatedAtRef.current = null;
        return;
      }

      setIsSyncing(true);
      try {
        const { progress: cloudData, createdAt } = await loadCloudProgress(
          firebaseUser.uid
        );
        cloudCreatedAtRef.current = createdAt;

        const local = loadLocalProgress();
        const seededLocal: PlayerProgress = {
          ...local,
          uid: firebaseUser.uid,
          displayName:
            local.displayName === 'Player One' && firebaseUser.displayName
              ? firebaseUser.displayName.slice(0, 40)
              : local.displayName,
        };

        const finalMerged = cloudData
          ? mergeProgress(seededLocal, cloudData)
          : recalculateProgressStats(seededLocal);

        setProgress(finalMerged);
        saveLocalProgress(finalMerged);
        cloudCreatedAtRef.current = await saveCloudProgress(
          firebaseUser.uid,
          finalMerged,
          createdAt
        );
      } catch (err) {
        console.error('Cloud sync failed:', err);
      } finally {
        setIsSyncing(false);
      }
    });
    return unsub;
  }, []);

  // Persist local immediately and debounce cloud saves (>= 1.2s) for quota efficiency
  const updateProgress = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress) => {
      setProgress((prev) => {
        const next = recalculateProgressStats(updater(prev));
        saveLocalProgress(next);

        if (auth.currentUser) {
          if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
          const uid = auth.currentUser.uid;
          syncTimerRef.current = setTimeout(async () => {
            setIsSyncing(true);
            try {
              cloudCreatedAtRef.current = await saveCloudProgress(
                uid,
                next,
                cloudCreatedAtRef.current
              );
            } catch (err) {
              console.error('Background cloud save error:', err);
            } finally {
              setIsSyncing(false);
            }
          }, 1200);
        }
        return next;
      });
    },
    []
  );

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in canceled or failed:', err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setProgress((prev) => ({ ...prev, uid: 'guest' }));
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleToggleMute = () => {
    soundEngine.muted = !muted;
    setMuted(!muted);
  };

  const handleQuickContinue = () => {
    // Find first uncompleted level 1..100
    let nextId = 1;
    for (let i = 1; i <= 100; i++) {
      if (!progress.completedLevels[String(i)]) {
        nextId = i;
        break;
      }
    }
    setActiveLevelId(nextId);
    setScreen('PLAYING_PUZZLE');
  };

  const handleUseHint = useCallback(() => {
    if (progress.hintsRemaining <= 0) return false;
    updateProgress((prev) => ({
      ...prev,
      hintsRemaining: Math.max(0, prev.hintsRemaining - 1),
    }));
    return true;
  }, [progress.hintsRemaining, updateProgress]);

  const openRewardedAdForCoinsAndHint = () => {
    setRewardModal({
      open: true,
      label: '+35 Coins & +1 Hint',
      onReward: () => {
        updateProgress((prev) => ({
          ...prev,
          coins: prev.coins + 35,
          hintsRemaining: prev.hintsRemaining + 1,
          adRewardsClaimed: prev.adRewardsClaimed + 1,
        }));
        setRewardModal((r) => ({ ...r, open: false }));
      },
    });
  };

  const handleLevelComplete = useCallback(
    (res: {
      levelId: number;
      score: number;
      stars: 1 | 2 | 3;
      moves: number;
      timeSec: number;
      coinsEarned: number;
    }) => {
      solvedCountThisSessionRef.current += 1;
      updateProgress((prev) => {
        const key = String(res.levelId);
        const existing = prev.completedLevels[key];
        const updatedRecord = existing
          ? {
              stars: Math.max(existing.stars, res.stars) as 1 | 2 | 3,
              bestScore: Math.max(existing.bestScore, res.score),
              bestTimeSec: Math.min(existing.bestTimeSec, res.timeSec),
              bestMoves: Math.min(existing.bestMoves, res.moves),
            }
          : {
              stars: res.stars,
              bestScore: res.score,
              bestTimeSec: res.timeSec,
              bestMoves: res.moves,
            };

        return {
          ...prev,
          coins: prev.coins + res.coinsEarned,
          completedLevels: {
            ...prev.completedLevels,
            [key]: updatedRecord,
          },
        };
      });

      if (!progress.adsRemoved && solvedCountThisSessionRef.current % 3 === 0) {
        setTimeout(() => setInterstitialOpen(true), 600);
      }
    },
    [progress.adsRemoved, updateProgress]
  );

  const handleFinishQuiz = useCallback(
    (score: number, correctCount: number, _diff: Difficulty | 'mixed') => {
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins + correctCount * 4,
        quizPlayed: prev.quizPlayed + 1,
        bestQuizScore: Math.max(prev.bestQuizScore, score),
      }));
    },
    [updateProgress]
  );

  const handleDuelFinished = useCallback(
    (won: boolean, tie: boolean, _score: number) => {
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins + (won ? 30 : tie ? 10 : 5),
        duelWins: prev.duelWins + (won ? 1 : 0),
        duelRating: Math.max(100, prev.duelRating + (won ? 25 : tie ? 5 : -10)),
      }));
    },
    [updateProgress]
  );

  const handleCompleteDaily = useCallback(
    (dateKey: string, score: number, timeMs: number, moves: number) => {
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins + 60,
        dailyStreak: prev.lastDailyDate === dateKey ? prev.dailyStreak : prev.dailyStreak + 1,
        lastDailyDate: dateKey,
        totalScore: prev.totalScore + score,
      }));
      if (auth.currentUser) {
        submitDailyCompletion(
          auth.currentUser.uid,
          progress,
          dateKey,
          score,
          timeMs,
          moves
        ).catch((err) => console.error('Daily submit error:', err));
      }
    },
    [progress, updateProgress]
  );

  const showBanner = screen !== 'TITLE' && screen !== 'PLAYING_PUZZLE';

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1120]">
      <div className="flex-1 flex flex-col">
        {screen === 'TITLE' && (
          <TitleScreen
            progress={progress}
            isSignedIn={Boolean(user)}
            isSyncing={isSyncing}
            muted={muted}
            onToggleMute={handleToggleMute}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onNavigate={setScreen}
            onQuickContinue={handleQuickContinue}
          />
        )}

        {screen === 'CAMPAIGN_MAP' && (
          <CampaignMap
            progress={progress}
            onSelectLevel={(id) => {
              setActiveLevelId(id);
              setScreen('PLAYING_PUZZLE');
            }}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'PLAYING_PUZZLE' && (
          <PuzzleBoard
            level={getLevel(activeLevelId)}
            modeLabel={`Level ${activeLevelId} of 100`}
            hintsRemaining={progress.hintsRemaining}
            muted={muted}
            onToggleMute={handleToggleMute}
            onUseHint={handleUseHint}
            onWatchAdForHint={() =>
              setRewardModal({
                open: true,
                label: '+2 Free Hints & +20 Coins',
                onReward: () => {
                  updateProgress((prev) => ({
                    ...prev,
                    hintsRemaining: prev.hintsRemaining + 2,
                    coins: prev.coins + 20,
                    adRewardsClaimed: prev.adRewardsClaimed + 1,
                  }));
                  setRewardModal((r) => ({ ...r, open: false }));
                },
              })
            }
            onWatchAdDoubleCoins={(bonusCoins) =>
              setRewardModal({
                open: true,
                label: `+${bonusCoins} Bonus Coins (2x Reward)`,
                onReward: () => {
                  updateProgress((prev) => ({
                    ...prev,
                    coins: prev.coins + bonusCoins,
                    adRewardsClaimed: prev.adRewardsClaimed + 1,
                  }));
                  setRewardModal((r) => ({ ...r, open: false }));
                },
              })
            }
            onComplete={handleLevelComplete}
            onNextLevel={
              activeLevelId < 100
                ? () => setActiveLevelId((id) => Math.min(100, id + 1))
                : undefined
            }
            onExit={() => setScreen('CAMPAIGN_MAP')}
          />
        )}

        {screen === 'PLAYING_QUIZ' && (
          <QuizArena
            bestQuizScore={progress.bestQuizScore}
            onFinishQuiz={handleFinishQuiz}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'PLAYING_DAILY' && (
          <DailyChallengeView
            progress={progress}
            isSignedIn={Boolean(user)}
            muted={muted}
            onToggleMute={handleToggleMute}
            onUseHint={handleUseHint}
            onWatchAdForHint={() =>
              setRewardModal({
                open: true,
                label: '+2 Free Hints & +20 Coins',
                onReward: () => {
                  updateProgress((prev) => ({
                    ...prev,
                    hintsRemaining: prev.hintsRemaining + 2,
                    coins: prev.coins + 20,
                    adRewardsClaimed: prev.adRewardsClaimed + 1,
                  }));
                  setRewardModal((r) => ({ ...r, open: false }));
                },
              })
            }
            onCompleteDaily={handleCompleteDaily}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'ONLINE_ARENA' && (
          <OnlineArena
            progress={progress}
            onDuelFinished={handleDuelFinished}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'SCOREBOARD' && (
          <ScoreboardView
            progress={progress}
            onPlayLevel={(id) => {
              setActiveLevelId(id);
              setScreen('PLAYING_PUZZLE');
            }}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'LEADERBOARD' && (
          <LeaderboardView
            currentUid={progress.uid}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'PROFILE' && (
          <ProfileView
            progress={progress}
            isSignedIn={Boolean(user)}
            isSyncing={isSyncing}
            onUpdateProfile={(patch) =>
              updateProgress((prev) => ({ ...prev, ...patch }))
            }
            onForceSync={async () => {
              if (!auth.currentUser) return;
              setIsSyncing(true);
              try {
                cloudCreatedAtRef.current = await saveCloudProgress(
                  auth.currentUser.uid,
                  progress,
                  cloudCreatedAtRef.current
                );
              } finally {
                setIsSyncing(false);
              }
            }}
            onSignIn={handleSignIn}
            onBack={() => setScreen('TITLE')}
          />
        )}

        {screen === 'MONETIZATION' && (
          <MonetizationConsole
            progress={progress}
            onUpdateAdConfig={(cfg) =>
              updateProgress((prev) => ({ ...prev, adMobConfig: cfg }))
            }
            onWatchRewarded={openRewardedAdForCoinsAndHint}
            onPurchaseAdFree={() =>
              updateProgress((prev) =>
                prev.coins >= 350
                  ? { ...prev, coins: prev.coins - 350, adsRemoved: true }
                  : prev
              )
            }
            onBuyHints={() =>
              updateProgress((prev) =>
                prev.coins >= 60
                  ? { ...prev, coins: prev.coins - 60, hintsRemaining: prev.hintsRemaining + 5 }
                  : prev
              )
            }
            onBack={() => setScreen('TITLE')}
          />
        )}
      </div>

      {showBanner && (
        <AdMobAdaptiveBanner
          adsRemoved={progress.adsRemoved}
          unitId={progress.adMobConfig.bannerUnitId}
          onWatchRewarded={openRewardedAdForCoinsAndHint}
          onOpenStudio={() => setScreen('MONETIZATION')}
        />
      )}

      <AdMobRewardedModal
        isOpen={rewardModal.open}
        unitId={progress.adMobConfig.rewardedUnitId}
        rewardLabel={rewardModal.label}
        onComplete={rewardModal.onReward}
        onCancel={() => setRewardModal((r) => ({ ...r, open: false }))}
      />

      <AdMobInterstitialModal
        isOpen={interstitialOpen}
        unitId={progress.adMobConfig.interstitialUnitId}
        onClose={() => setInterstitialOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
