export type Difficulty = 'easy' | 'moderate' | 'difficult';

export type Operator = '+' | '-' | '×' | '÷';

export type GameScreen =
  | 'TITLE'
  | 'CAMPAIGN_MAP'
  | 'PLAYING_PUZZLE'
  | 'PLAYING_QUIZ'
  | 'PLAYING_DAILY'
  | 'ONLINE_ARENA'
  | 'SCOREBOARD'
  | 'LEADERBOARD'
  | 'PROFILE'
  | 'MONETIZATION';

export interface EquationSlot {
  id: string;
  expectedValue: number;
}

export type EquationToken =
  | { kind: 'slot'; slotIndex: number }
  | { kind: 'op'; value: Operator }
  | { kind: 'paren'; value: '(' | ')' }
  | { kind: 'num'; value: number }
  | { kind: 'equals' };

export interface PuzzleEquation {
  tokens: EquationToken[];
  target: number;
}

export interface PuzzleLevel {
  id: number;
  title: string;
  difficulty: Difficulty;
  parMoves: number;
  basePoints: number;
  equations: PuzzleEquation[];
  solution: number[];
  trayNumbers: number[];
}

export interface LevelCompletionRecord {
  stars: 1 | 2 | 3;
  bestScore: number;
  bestTimeSec: number;
  bestMoves: number;
}

export interface PlayerProgress {
  uid: string;
  displayName: string;
  avatarId: string;
  frameId: string;
  titleTag: string;
  coins: number;
  hintsRemaining: number;
  adsRemoved: boolean;
  adRewardsClaimed: number;
  totalScore: number;
  easyCleared: number;
  moderateCleared: number;
  difficultCleared: number;
  bestQuizScore: number;
  quizPlayed: number;
  duelWins: number;
  duelRating: number;
  dailyStreak: number;
  lastDailyDate: string;
  completedLevels: Record<string, LevelCompletionRecord>;
  unlockedCosmetics: string[];
  adMobConfig: {
    publisherId: string;
    bannerUnitId: string;
    interstitialUnitId: string;
    rewardedUnitId: string;
  };
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  avatarId: string;
  frameId: string;
  titleTag: string;
  totalScore: number;
  levelsCleared: number;
  bestQuizScore: number;
  duelWins: number;
  duelRating: number;
  dailyStreak: number;
  isPublic: boolean;
}

export interface DailyCompletionRecord {
  uid: string;
  dateKey: string;
  displayName: string;
  avatarId: string;
  score: number;
  timeMs: number;
  moves: number;
}

export interface QuizQuestion {
  id: string;
  difficulty: Difficulty;
  category: 'missing_op' | 'solve_x' | 'expression' | 'compare';
  prompt: string;
  choices: string[];
  correctAnswer: string;
  explanation: string;
}

export interface AvatarOption {
  id: string;
  name: string;
  imageUrl?: string;
  accentHex: string;
  cost: number;
}

export interface FrameOption {
  id: string;
  name: string;
  borderClass: string;
  ringColor: string;
  cost: number;
}
