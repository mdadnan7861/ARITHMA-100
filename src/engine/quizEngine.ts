import { Difficulty, Operator, QuizQuestion } from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueNumericChoices(correct: number, count = 4): string[] {
  const set = new Set<number>([correct]);
  const offsets = [-12, -8, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 8, 10, 12];
  let safety = 0;
  while (set.size < count && safety < 40) {
    safety++;
    const delta = offsets[randInt(0, offsets.length - 1)];
    const candidate = correct + delta;
    if (candidate >= 0 || correct < 0) {
      set.add(candidate);
    }
  }
  while (set.size < count) {
    set.add(correct + set.size + 1);
  }
  return shuffle(Array.from(set).map(String));
}

export function generateQuizQuestion(difficulty: Difficulty, index: number): QuizQuestion {
  const id = `q_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`;
  const roll = Math.random();

  // Category 1: Missing operator
  if (roll < 0.34) {
    const ops: Operator[] = ['+', '-', '×', '÷'];
    const op = difficulty === 'easy'
      ? ops[randInt(0, 1)]
      : ops[randInt(0, 3)];

    let a = randInt(difficulty === 'easy' ? 4 : 6, difficulty === 'difficult' ? 28 : 16);
    let b = randInt(2, difficulty === 'difficult' ? 14 : 9);
    if (op === '÷') {
      const q = randInt(3, difficulty === 'difficult' ? 18 : 12);
      a = b * q;
    } else if (op === '-' && b > a) {
      [a, b] = [b, a];
    }
    const result =
      op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b;

    return {
      id,
      difficulty,
      category: 'missing_op',
      prompt: `${a}  ?  ${b}  =  ${result}`,
      choices: ['+', '-', '×', '÷'],
      correctAnswer: op,
      explanation: `${a} ${op} ${b} = ${result}`,
    };
  }

  // Category 2: Solve for X
  if (roll < 0.67) {
    if (difficulty === 'easy') {
      const x = randInt(3, 18);
      const b = randInt(4, 15);
      const sum = x + b;
      return {
        id,
        difficulty,
        category: 'solve_x',
        prompt: `X + ${b} = ${sum}   (Find X)`,
        choices: uniqueNumericChoices(x),
        correctAnswer: String(x),
        explanation: `X = ${sum} - ${b} = ${x}`,
      };
    }

    const coef = randInt(2, difficulty === 'difficult' ? 8 : 5);
    const x = randInt(3, difficulty === 'difficult' ? 15 : 10);
    const offset = randInt(2, 14);
    const addSign = Math.random() > 0.4;
    const rhs = addSign ? coef * x + offset : coef * x - offset;
    return {
      id,
      difficulty,
      category: 'solve_x',
      prompt: `${coef} × X ${addSign ? '+' : '-'} ${offset} = ${rhs}   (Find X)`,
      choices: uniqueNumericChoices(x),
      correctAnswer: String(x),
      explanation: `${coef} × ${x} ${addSign ? '+' : '-'} ${offset} = ${rhs}`,
    };
  }

  // Category 3: Multi-step Expression Evaluation
  if (difficulty === 'easy') {
    const a = randInt(6, 20);
    const b = randInt(3, 12);
    const c = randInt(2, 9);
    const ans = a + b - c;
    return {
      id,
      difficulty,
      category: 'expression',
      prompt: `${a} + ${b} - ${c} = ?`,
      choices: uniqueNumericChoices(ans),
      correctAnswer: String(ans),
      explanation: `${a} + ${b} - ${c} = ${ans}`,
    };
  }

  if (difficulty === 'moderate') {
    const a = randInt(3, 9);
    const b = randInt(2, 8);
    const c = randInt(4, 16);
    const ans = a * b + c;
    return {
      id,
      difficulty,
      category: 'expression',
      prompt: `${a} × ${b} + ${c} = ?`,
      choices: uniqueNumericChoices(ans),
      correctAnswer: String(ans),
      explanation: `Multiply first: ${a * b} + ${c} = ${ans}`,
    };
  }

  // Difficult: parentheses + division/multiplication
  const a = randInt(4, 12);
  const b = randInt(3, 9);
  const c = randInt(2, 7);
  const d = randInt(2, 12);
  const ans = (a + b) * c - d;
  return {
    id,
    difficulty,
    category: 'expression',
    prompt: `(${a} + ${b}) × ${c} - ${d} = ?`,
    choices: uniqueNumericChoices(ans),
    correctAnswer: String(ans),
    explanation: `(${a + b}) × ${c} - ${d} = ${ans}`,
  };
}

export function generateQuizDeck(difficulty: Difficulty | 'mixed', count = 10): QuizQuestion[] {
  const diffs: Difficulty[] = ['easy', 'moderate', 'difficult'];
  return Array.from({ length: count }, (_, idx) => {
    const d = difficulty === 'mixed' ? diffs[idx % 3] : difficulty;
    return generateQuizQuestion(d, idx);
  });
}
