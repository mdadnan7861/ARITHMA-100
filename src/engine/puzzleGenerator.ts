import { Difficulty, EquationToken, Operator, PuzzleEquation, PuzzleLevel } from '../types/game';

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function applyOp(a: number, op: Operator, b: number): number | null {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      if (b === 0 || a % b !== 0) return null;
      return a / b;
  }
}

export function evaluateTokens(tokens: EquationToken[], values: (number | null)[]): number | null {
  // Shunting-yard / recursive descent over numbers, ops, and parentheses (stops before '=')
  const output: (number | Operator)[] = [];
  const opStack: (Operator | '(')[] = [];
  const prec: Record<Operator, number> = { '+': 1, '-': 1, '×': 2, '÷': 2 };

  for (const tok of tokens) {
    if (tok.kind === 'equals') break;
    if (tok.kind === 'slot') {
      const val = values[tok.slotIndex];
      if (val === null || val === undefined) return null;
      output.push(val);
    } else if (tok.kind === 'num') {
      output.push(tok.value);
    } else if (tok.kind === 'paren' && tok.value === '(') {
      opStack.push('(');
    } else if (tok.kind === 'paren' && tok.value === ')') {
      while (opStack.length > 0 && opStack[opStack.length - 1] !== '(') {
        const popped = opStack.pop()!;
        if (popped !== '(') output.push(popped);
      }
      if (opStack[opStack.length - 1] === '(') opStack.pop();
    } else if (tok.kind === 'op') {
      while (
        opStack.length > 0 &&
        opStack[opStack.length - 1] !== '(' &&
        prec[opStack[opStack.length - 1] as Operator] >= prec[tok.value]
      ) {
        output.push(opStack.pop() as Operator);
      }
      opStack.push(tok.value);
    }
  }

  while (opStack.length > 0) {
    const popped = opStack.pop()!;
    if (popped !== '(') output.push(popped);
  }

  const evalStack: number[] = [];
  for (const item of output) {
    if (typeof item === 'number') {
      evalStack.push(item);
    } else {
      const b = evalStack.pop();
      const a = evalStack.pop();
      if (a === undefined || b === undefined) return null;
      const res = applyOp(a, item, b);
      if (res === null) return null;
      evalStack.push(res);
    }
  }
  return evalStack.length === 1 ? evalStack[0] : null;
}

export function getDifficultyForLevel(levelId: number): Difficulty {
  if (levelId <= 35) return 'easy';
  if (levelId <= 70) return 'moderate';
  return 'difficult';
}

const LEVEL_TITLES: Record<Difficulty, string[]> = {
  easy: [
    'First Balance', 'Twin Sums', 'Step Stone', 'Even Exchange', 'Copper Triad',
    'Amber Gate', 'Even Drift', 'Prime Key', 'Slate Bridge', 'Mirror Sum',
    'Sunlit Scale', 'Threefold Path', 'Quiet Ratio', 'Steady Pulse', 'Cornerstone',
  ],
  moderate: [
    'Factor Lock', 'Cross Product', 'Brass Gear', 'Quotient Vault', 'Order of Play',
    'Twin Fulcrum', 'Harmonic Split', 'Vault Cipher', 'Prism Matrix', 'Relay Grid',
    'Iron Pendulum', 'Dual Resonance', 'Pivot Equation', 'Clockwork Ring', 'Meridian',
  ],
  difficult: [
    'Parenthesis Gate', 'Apex Theorem', 'Grand Astrolabe', 'Chained Axiom', 'Obsidian Vault',
    'Sovereign Scale', 'Integral Lock', 'Delta Matrix', 'Crown Sequence', 'Final Equilibrium',
  ],
};

function generateEasyLevel(levelId: number, rng: () => number): PuzzleLevel {
  const useThreeSlots = levelId > 10;
  const ops: Operator[] = levelId <= 5 ? ['+'] : ['+', '-'];

  if (!useThreeSlots) {
    const op = ops[Math.floor(rng() * ops.length)];
    let a = randInt(rng, 2, 12 + Math.floor(levelId / 2));
    let b = randInt(rng, 2, 10 + Math.floor(levelId / 2));
    if (op === '-' && b > a) [a, b] = [b, a];
    const target = op === '+' ? a + b : a - b;
    const d1 = Math.max(1, a + randInt(rng, -3, 4) || a + 2);
    const d2 = Math.max(1, b + randInt(rng, 1, 5));
    const trayNumbers = shuffleWithRng([a, b, d1 === a ? d1 + 1 : d1, d2], rng);

    return {
      id: levelId,
      title: LEVEL_TITLES.easy[(levelId - 1) % LEVEL_TITLES.easy.length],
      difficulty: 'easy',
      parMoves: 2,
      basePoints: 100 + levelId * 5,
      equations: [
        {
          tokens: [
            { kind: 'slot', slotIndex: 0 },
            { kind: 'op', value: op },
            { kind: 'slot', slotIndex: 1 },
            { kind: 'equals' },
          ],
          target,
        },
      ],
      solution: [a, b],
      trayNumbers,
    };
  }

  // 3 slots: A op1 B op2 C = target
  const op1 = ops[Math.floor(rng() * ops.length)];
  const op2 = ops[Math.floor(rng() * ops.length)];
  let a = randInt(rng, 4, 18);
  let b = randInt(rng, 2, 12);
  let c = randInt(rng, 2, 10);
  if (op1 === '-' && b >= a) a = b + randInt(rng, 3, 9);
  const mid = op1 === '+' ? a + b : a - b;
  if (op2 === '-' && c >= mid) c = Math.max(1, mid - randInt(rng, 1, 4));
  const target = op2 === '+' ? mid + c : mid - c;
  const distractor = randInt(rng, 2, 15);
  const trayNumbers = shuffleWithRng([a, b, c, distractor], rng);

  return {
    id: levelId,
    title: LEVEL_TITLES.easy[(levelId - 1) % LEVEL_TITLES.easy.length],
    difficulty: 'easy',
    parMoves: 3,
    basePoints: 120 + levelId * 6,
    equations: [
      {
        tokens: [
          { kind: 'slot', slotIndex: 0 },
          { kind: 'op', value: op1 },
          { kind: 'slot', slotIndex: 1 },
          { kind: 'op', value: op2 },
          { kind: 'slot', slotIndex: 2 },
          { kind: 'equals' },
        ],
        target,
      },
    ],
    solution: [a, b, c],
    trayNumbers,
  };
}

function generateModerateLevel(levelId: number, rng: () => number): PuzzleLevel {
  const isDualEquation = levelId % 2 === 0;

  if (!isDualEquation) {
    // 3 or 4 slots with × or ÷ and + or -
    const useDiv = levelId % 3 === 0;
    const op2: Operator = rng() > 0.45 ? '+' : '-';

    if (useDiv) {
      const b = randInt(rng, 2, 9);
      const q = randInt(rng, 3, 12);
      const a = b * q;
      const c = randInt(rng, 2, 14);
      const target = op2 === '+' ? q + c : Math.max(1, q - c);
      const adjustedC = op2 === '-' && c >= q ? Math.max(1, q - 1) : c;
      const finalTarget = op2 === '+' ? q + adjustedC : q - adjustedC;
      const d1 = randInt(rng, 2, 12);
      const d2 = randInt(rng, 3, 15);
      return {
        id: levelId,
        title: LEVEL_TITLES.moderate[(levelId - 36) % LEVEL_TITLES.moderate.length],
        difficulty: 'moderate',
        parMoves: 3,
        basePoints: 200 + levelId * 6,
        equations: [
          {
            tokens: [
              { kind: 'slot', slotIndex: 0 },
              { kind: 'op', value: '÷' },
              { kind: 'slot', slotIndex: 1 },
              { kind: 'op', value: op2 },
              { kind: 'slot', slotIndex: 2 },
              { kind: 'equals' },
            ],
            target: finalTarget,
          },
        ],
        solution: [a, b, adjustedC],
        trayNumbers: shuffleWithRng([a, b, adjustedC, d1, d2], rng),
      };
    }

    const a = randInt(rng, 2, 11);
    const b = randInt(rng, 2, 9);
    const c = randInt(rng, 2, 15);
    const prod = a * b;
    const adjustedC = op2 === '-' && c >= prod ? Math.max(1, prod - 2) : c;
    const target = op2 === '+' ? prod + adjustedC : prod - adjustedC;
    const d1 = randInt(rng, 2, 12);
    const d2 = randInt(rng, 3, 16);

    return {
      id: levelId,
      title: LEVEL_TITLES.moderate[(levelId - 36) % LEVEL_TITLES.moderate.length],
      difficulty: 'moderate',
      parMoves: 3,
      basePoints: 210 + levelId * 6,
      equations: [
        {
          tokens: [
            { kind: 'slot', slotIndex: 0 },
            { kind: 'op', value: '×' },
            { kind: 'slot', slotIndex: 1 },
            { kind: 'op', value: op2 },
            { kind: 'slot', slotIndex: 2 },
            { kind: 'equals' },
          ],
          target,
        },
      ],
      solution: [a, b, adjustedC],
      trayNumbers: shuffleWithRng([a, b, adjustedC, d1, d2], rng),
    };
  }

  // Dual linked equations sharing a 4-tile pool (+ 1 distractor)
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 3, 9);
  const c = randInt(rng, 2, 12);
  const d = randInt(rng, 2, 10);
  const target1 = a * b;
  const target2 = c + d;
  const distractor = randInt(rng, 4, 18);

  return {
    id: levelId,
    title: LEVEL_TITLES.moderate[(levelId - 36) % LEVEL_TITLES.moderate.length],
    difficulty: 'moderate',
    parMoves: 4,
    basePoints: 240 + levelId * 7,
    equations: [
      {
        tokens: [
          { kind: 'slot', slotIndex: 0 },
          { kind: 'op', value: '×' },
          { kind: 'slot', slotIndex: 1 },
          { kind: 'equals' },
        ],
        target: target1,
      },
      {
        tokens: [
          { kind: 'slot', slotIndex: 2 },
          { kind: 'op', value: '+' },
          { kind: 'slot', slotIndex: 3 },
          { kind: 'equals' },
        ],
        target: target2,
      },
    ],
    solution: [a, b, c, d],
    trayNumbers: shuffleWithRng([a, b, c, d, distractor], rng),
  };
}

function generateDifficultLevel(levelId: number, rng: () => number): PuzzleLevel {
  const mode = levelId % 3;

  if (mode === 0) {
    // Parentheses equation: ( [0] + [1] ) × [2] - [3] = Target
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 3, 9);
    const c = randInt(rng, 2, 7);
    const d = randInt(rng, 1, 12);
    const target = (a + b) * c - d;
    const d1 = randInt(rng, 2, 11);
    const d2 = randInt(rng, 3, 13);

    return {
      id: levelId,
      title: LEVEL_TITLES.difficult[(levelId - 71) % LEVEL_TITLES.difficult.length],
      difficulty: 'difficult',
      parMoves: 4,
      basePoints: 350 + levelId * 8,
      equations: [
        {
          tokens: [
            { kind: 'paren', value: '(' },
            { kind: 'slot', slotIndex: 0 },
            { kind: 'op', value: '+' },
            { kind: 'slot', slotIndex: 1 },
            { kind: 'paren', value: ')' },
            { kind: 'op', value: '×' },
            { kind: 'slot', slotIndex: 2 },
            { kind: 'op', value: '-' },
            { kind: 'slot', slotIndex: 3 },
            { kind: 'equals' },
          ],
          target,
        },
      ],
      solution: [a, b, c, d],
      trayNumbers: shuffleWithRng([a, b, c, d, d1, d2], rng),
    };
  }

  if (mode === 1) {
    // Dual cross-constraint: [0] × [1] + [2] = T1 AND [0] + [3] - [4] = T2 (notice [0] is shared across both!)
    const a = randInt(rng, 3, 9);
    const b = randInt(rng, 2, 8);
    const c = randInt(rng, 2, 14);
    const d = randInt(rng, 5, 16);
    const e = randInt(rng, 2, Math.max(3, a + d - 2));
    const t1 = a * b + c;
    const t2 = a + d - e;
    const dist = randInt(rng, 3, 15);

    return {
      id: levelId,
      title: LEVEL_TITLES.difficult[(levelId - 71) % LEVEL_TITLES.difficult.length],
      difficulty: 'difficult',
      parMoves: 5,
      basePoints: 380 + levelId * 8,
      equations: [
        {
          tokens: [
            { kind: 'slot', slotIndex: 0 },
            { kind: 'op', value: '×' },
            { kind: 'slot', slotIndex: 1 },
            { kind: 'op', value: '+' },
            { kind: 'slot', slotIndex: 2 },
            { kind: 'equals' },
          ],
          target: t1,
        },
        {
          tokens: [
            { kind: 'slot', slotIndex: 0 },
            { kind: 'op', value: '+' },
            { kind: 'slot', slotIndex: 3 },
            { kind: 'op', value: '-' },
            { kind: 'slot', slotIndex: 4 },
            { kind: 'equals' },
          ],
          target: t2,
        },
      ],
      solution: [a, b, c, d, e],
      trayNumbers: shuffleWithRng([a, b, c, d, e, dist], rng),
    };
  }

  // Exact Division + Multiplication chain: [0] ÷ [1] × [2] + [3] = Target
  const b = randInt(rng, 2, 8);
  const q = randInt(rng, 2, 9);
  const a = b * q;
  const c = randInt(rng, 2, 7);
  const d = randInt(rng, 3, 18);
  const target = q * c + d;
  const dist1 = randInt(rng, 2, 12);
  const dist2 = randInt(rng, 4, 16);

  return {
    id: levelId,
    title: LEVEL_TITLES.difficult[(levelId - 71) % LEVEL_TITLES.difficult.length],
    difficulty: 'difficult',
    parMoves: 4,
    basePoints: 400 + levelId * 9,
    equations: [
      {
        tokens: [
          { kind: 'slot', slotIndex: 0 },
          { kind: 'op', value: '÷' },
          { kind: 'slot', slotIndex: 1 },
          { kind: 'op', value: '×' },
          { kind: 'slot', slotIndex: 2 },
          { kind: 'op', value: '+' },
          { kind: 'slot', slotIndex: 3 },
          { kind: 'equals' },
        ],
        target,
      },
    ],
    solution: [a, b, c, d],
    trayNumbers: shuffleWithRng([a, b, c, d, dist1, dist2], rng),
  };
}

export function getLevel(levelId: number): PuzzleLevel {
  const clamped = Math.max(1, Math.min(100, levelId));
  const rng = createRng(clamped * 7919 + 104729);
  const diff = getDifficultyForLevel(clamped);
  if (diff === 'easy') return generateEasyLevel(clamped, rng);
  if (diff === 'moderate') return generateModerateLevel(clamped, rng);
  return generateDifficultLevel(clamped, rng);
}

export const ALL_LEVELS: PuzzleLevel[] = Array.from({ length: 100 }, (_, idx) => getLevel(idx + 1));

export function getDailyPuzzleSet(dateKey: string): PuzzleLevel[] {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rng = createRng(hash >>> 0);
  const easy = generateEasyLevel(randInt(rng, 12, 35), rng);
  const mod = generateModerateLevel(randInt(rng, 38, 70), rng);
  const diff = generateDifficultLevel(randInt(rng, 72, 100), rng);
  return [
    { ...easy, id: 901, title: 'Daily I · Warmup' },
    { ...mod, id: 902, title: 'Daily II · Precision' },
    { ...diff, id: 903, title: 'Daily III · Keystone' },
  ];
}

export function checkPuzzleSolved(level: PuzzleLevel, slotValues: (number | null)[]): boolean {
  return level.equations.every((eq) => {
    const val = evaluateTokens(eq.tokens, slotValues);
    return val !== null && val === eq.target;
  });
}

export function getMaxSlotIndex(level: PuzzleLevel): number {
  let maxIdx = 0;
  for (const eq of level.equations) {
    for (const tok of eq.tokens) {
      if (tok.kind === 'slot' && tok.slotIndex > maxIdx) {
        maxIdx = tok.slotIndex;
      }
    }
  }
  return maxIdx;
}
