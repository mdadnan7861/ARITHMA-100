import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DailyCompletionRecord,
  LeaderboardEntry,
  LevelCompletionRecord,
  PlayerProgress,
} from '../types/game';

const LOCAL_SAVE_KEY = 'arithma_100_local_save_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultProgress(uid = 'guest', displayName = 'Player One'): PlayerProgress {
  return {
    uid,
    displayName: displayName.slice(0, 40) || 'Player One',
    avatarId: 'astrolabe',
    frameId: 'slate',
    titleTag: 'Apprentice',
    coins: 100,
    hintsRemaining: 5,
    adsRemoved: false,
    adRewardsClaimed: 0,
    totalScore: 0,
    easyCleared: 0,
    moderateCleared: 0,
    difficultCleared: 0,
    bestQuizScore: 0,
    quizPlayed: 0,
    duelWins: 0,
    duelRating: 1000,
    dailyStreak: 0,
    lastDailyDate: '',
    completedLevels: {},
    unlockedCosmetics: ['astrolabe', 'sigma', 'slate', 'Apprentice'],
    adMobConfig: {
      publisherId: 'ca-app-pub-3940256099942544~3347511713',
      bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
      interstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
      rewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',
    },
  };
}

export function loadLocalProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const base = createDefaultProgress();
    return {
      ...base,
      ...parsed,
      adMobConfig: {
        ...base.adMobConfig,
        ...(parsed.adMobConfig || {}),
      },
      completedLevels: parsed.completedLevels || {},
      unlockedCosmetics:
        Array.isArray(parsed.unlockedCosmetics) && parsed.unlockedCosmetics.length > 0
          ? parsed.unlockedCosmetics.slice(0, 24)
          : base.unlockedCosmetics,
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveLocalProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function recalculateProgressStats(progress: PlayerProgress): PlayerProgress {
  let easyCleared = 0;
  let moderateCleared = 0;
  let difficultCleared = 0;
  let campaignScore = 0;

  for (const [idStr, rec] of Object.entries(progress.completedLevels)) {
    const id = Number(idStr);
    if (!Number.isFinite(id) || id < 1 || id > 100) continue;
    campaignScore += rec.bestScore || 0;
    if (id <= 35) easyCleared++;
    else if (id <= 70) moderateCleared++;
    else difficultCleared++;
  }

  return {
    ...progress,
    easyCleared: Math.min(35, easyCleared),
    moderateCleared: Math.min(35, moderateCleared),
    difficultCleared: Math.min(30, difficultCleared),
    totalScore: Math.max(progress.totalScore, campaignScore + progress.bestQuizScore),
  };
}

function sanitizeId(val: string, fallback: string): string {
  const clean = val.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
  return clean.length > 0 ? clean : fallback;
}

function sanitizeUid(val: string): string {
  return val.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeCompletedLevels(
  levels: Record<string, LevelCompletionRecord>
): Record<string, LevelCompletionRecord> {
  const result: Record<string, LevelCompletionRecord> = {};
  const entries = Object.entries(levels).slice(0, 100);
  for (const [k, v] of entries) {
    const idNum = Number(k);
    if (Number.isInteger(idNum) && idNum >= 1 && idNum <= 100 && v) {
      result[String(idNum)] = {
        stars: (clampInt(v.stars, 1, 3) as 1 | 2 | 3),
        bestScore: clampInt(v.bestScore, 0, 50000),
        bestTimeSec: clampInt(v.bestTimeSec, 1, 36000),
        bestMoves: clampInt(v.bestMoves, 1, 500),
      };
    }
  }
  return result;
}

export function mergeProgress(local: PlayerProgress, cloud: PlayerProgress): PlayerProgress {
  const mergedLevels: Record<string, LevelCompletionRecord> = { ...cloud.completedLevels };
  for (const [k, localRec] of Object.entries(local.completedLevels)) {
    const cloudRec = mergedLevels[k];
    if (!cloudRec) {
      mergedLevels[k] = localRec;
    } else {
      mergedLevels[k] = {
        stars: Math.max(cloudRec.stars, localRec.stars) as 1 | 2 | 3,
        bestScore: Math.max(cloudRec.bestScore, localRec.bestScore),
        bestTimeSec: Math.min(cloudRec.bestTimeSec, localRec.bestTimeSec),
        bestMoves: Math.min(cloudRec.bestMoves, localRec.bestMoves),
      };
    }
  }

  const unlockedSet = new Set([
    ...cloud.unlockedCosmetics,
    ...local.unlockedCosmetics,
  ]);

  const merged: PlayerProgress = {
    ...cloud,
    displayName: cloud.displayName || local.displayName,
    coins: Math.max(cloud.coins, local.coins),
    hintsRemaining: Math.max(cloud.hintsRemaining, local.hintsRemaining),
    adsRemoved: cloud.adsRemoved || local.adsRemoved,
    adRewardsClaimed: Math.max(cloud.adRewardsClaimed, local.adRewardsClaimed),
    bestQuizScore: Math.max(cloud.bestQuizScore, local.bestQuizScore),
    quizPlayed: Math.max(cloud.quizPlayed, local.quizPlayed),
    duelWins: Math.max(cloud.duelWins, local.duelWins),
    duelRating: Math.max(cloud.duelRating, local.duelRating),
    dailyStreak: Math.max(cloud.dailyStreak, local.dailyStreak),
    lastDailyDate:
      cloud.lastDailyDate >= local.lastDailyDate ? cloud.lastDailyDate : local.lastDailyDate,
    completedLevels: sanitizeCompletedLevels(mergedLevels),
    unlockedCosmetics: Array.from(unlockedSet).slice(0, 24),
    adMobConfig: local.adMobConfig,
  };

  return recalculateProgressStats(merged);
}

export async function loadCloudProgress(uid: string): Promise<{
  progress: PlayerProgress | null;
  createdAt: Timestamp | null;
}> {
  const cleanUid = sanitizeUid(uid);
  const path = `users/${cleanUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', cleanUid));
    if (!snap.exists()) {
      return { progress: null, createdAt: null };
    }
    const data = snap.data();
    const base = createDefaultProgress(cleanUid, String(data.displayName || 'Player'));
    return {
      progress: {
        ...base,
        uid: cleanUid,
        displayName: String(data.displayName || base.displayName).slice(0, 40),
        avatarId: String(data.avatarId || base.avatarId),
        frameId: String(data.frameId || base.frameId),
        titleTag: String(data.titleTag || base.titleTag),
        coins: Number(data.coins ?? base.coins),
        hintsRemaining: Number(data.hintsRemaining ?? base.hintsRemaining),
        adsRemoved: Boolean(data.adsRemoved),
        adRewardsClaimed: Number(data.adRewardsClaimed ?? 0),
        totalScore: Number(data.totalScore ?? 0),
        easyCleared: Number(data.easyCleared ?? 0),
        moderateCleared: Number(data.moderateCleared ?? 0),
        difficultCleared: Number(data.difficultCleared ?? 0),
        bestQuizScore: Number(data.bestQuizScore ?? 0),
        quizPlayed: Number(data.quizPlayed ?? 0),
        duelWins: Number(data.duelWins ?? 0),
        duelRating: Number(data.duelRating ?? 1000),
        dailyStreak: Number(data.dailyStreak ?? 0),
        lastDailyDate: String(data.lastDailyDate || ''),
        completedLevels: (data.completedLevels as Record<string, LevelCompletionRecord>) || {},
        unlockedCosmetics: Array.isArray(data.unlockedCosmetics)
          ? data.unlockedCosmetics
          : base.unlockedCosmetics,
      },
      createdAt: (data.createdAt as Timestamp) || null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  uid: string,
  progress: PlayerProgress,
  existingCreatedAt: Timestamp | null
): Promise<Timestamp | null> {
  const cleanUid = sanitizeUid(uid);
  const userPath = `users/${cleanUid}`;
  const lbPath = `leaderboard/${cleanUid}`;

  const safeDisplayName = (progress.displayName.trim() || 'Player').slice(0, 40);
  const safeAvatar = sanitizeId(progress.avatarId, 'astrolabe');
  const safeFrame = sanitizeId(progress.frameId, 'slate');
  const safeTitle = (progress.titleTag.trim() || 'Apprentice').slice(0, 40);
  const safeCosmetics = (
    progress.unlockedCosmetics.length > 0 ? progress.unlockedCosmetics : ['astrolabe']
  )
    .map((c) => c.slice(0, 40))
    .slice(0, 24);
  const safeLevels = sanitizeCompletedLevels(progress.completedLevels);

  const easyCleared = clampInt(progress.easyCleared, 0, 35);
  const moderateCleared = clampInt(progress.moderateCleared, 0, 35);
  const difficultCleared = clampInt(progress.difficultCleared, 0, 30);
  const levelsCleared = clampInt(easyCleared + moderateCleared + difficultCleared, 0, 100);

  const basePayload = {
    uid: cleanUid,
    displayName: safeDisplayName,
    avatarId: safeAvatar,
    frameId: safeFrame,
    titleTag: safeTitle,
    coins: clampInt(progress.coins, 0, 1000000),
    hintsRemaining: clampInt(progress.hintsRemaining, 0, 9999),
    adsRemoved: Boolean(progress.adsRemoved),
    adRewardsClaimed: clampInt(progress.adRewardsClaimed, 0, 100000),
    totalScore: clampInt(progress.totalScore, 0, 10000000),
    easyCleared,
    moderateCleared,
    difficultCleared,
    bestQuizScore: clampInt(progress.bestQuizScore, 0, 1000000),
    quizPlayed: clampInt(progress.quizPlayed, 0, 1000000),
    duelWins: clampInt(progress.duelWins, 0, 1000000),
    duelRating: clampInt(progress.duelRating, 0, 10000),
    dailyStreak: clampInt(progress.dailyStreak, 0, 10000),
    lastDailyDate: String(progress.lastDailyDate || '').slice(0, 20),
    completedLevels: safeLevels,
    unlockedCosmetics: safeCosmetics,
  };

  try {
    if (existingCreatedAt) {
      await updateDoc(doc(db, 'users', cleanUid), {
        ...basePayload,
        createdAt: existingCreatedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', cleanUid), {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // Sync PII-free public leaderboard document
  try {
    const lbRef = doc(db, 'leaderboard', cleanUid);
    const lbSnap = await getDoc(lbRef);
    const lbPayload = {
      uid: cleanUid,
      displayName: safeDisplayName,
      avatarId: safeAvatar,
      frameId: safeFrame,
      titleTag: safeTitle,
      totalScore: clampInt(progress.totalScore, 0, 10000000),
      levelsCleared,
      bestQuizScore: clampInt(progress.bestQuizScore, 0, 1000000),
      duelWins: clampInt(progress.duelWins, 0, 1000000),
      duelRating: clampInt(progress.duelRating, 0, 10000),
      dailyStreak: clampInt(progress.dailyStreak, 0, 10000),
      isPublic: true,
      updatedAt: serverTimestamp(),
    };

    if (lbSnap.exists()) {
      await updateDoc(lbRef, lbPayload);
    } else {
      await setDoc(lbRef, lbPayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, lbPath);
  }

  if (!existingCreatedAt) {
    const snap = await getDoc(doc(db, 'users', cleanUid));
    return (snap.data()?.createdAt as Timestamp) || null;
  }
  return existingCreatedAt;
}

export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as LeaderboardEntry)
      .sort((a, b) => b.totalScore - a.totalScore);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitDailyCompletion(
  uid: string,
  progress: PlayerProgress,
  dateKey: string,
  score: number,
  timeMs: number,
  moves: number
): Promise<void> {
  const cleanUid = sanitizeUid(uid);
  const cleanDate = dateKey.replace(/[^0-9\-]/g, '').slice(0, 16);
  const completionId = `${cleanDate}_${cleanUid}`;
  const path = `dailyCompletions/${completionId}`;
  try {
    const existingSnap = await getDoc(doc(db, 'dailyCompletions', completionId));
    if (existingSnap.exists()) return; // Immutable once submitted for the day
    await setDoc(doc(db, 'dailyCompletions', completionId), {
      uid: cleanUid,
      dateKey: cleanDate,
      displayName: (progress.displayName.trim() || 'Player').slice(0, 40),
      avatarId: sanitizeId(progress.avatarId, 'astrolabe'),
      score: clampInt(score, 0, 100000),
      timeMs: clampInt(timeMs, 500, 3600000),
      moves: clampInt(moves, 1, 500),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchDailyLeaderboard(dateKey: string): Promise<DailyCompletionRecord[]> {
  const path = 'dailyCompletions';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as DailyCompletionRecord)
      .filter((r) => r.dateKey === dateKey)
      .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
