import {
  ColorId,
  CONSOLE_COLORS,
  DeductionInsight,
  FeedbackType,
  GuessRow,
  HintMode,
} from '../types/game';

/**
 * Deterministic 600-level campaign generator inspired by the GiiKER Super Decoder.
 * Levels 1-100: Easy mode (Direct Hints by default, distinct 4 colors).
 * Levels 101-600: Advanced mode (Indirect Hints by default; levels 350+ can include duplicates if enabled).
 */
export function generateCampaignLevelCode(
  level: number,
  allowDuplicates = false
): { secretCode: ColorId[]; recommendedHintMode: HintMode; prefilledClue?: ColorId[] } {
  const clamped = Math.max(1, Math.min(600, Math.floor(level)));
  // Deterministic Mulberry32 PRNG seeded by level number
  let seed = (clamped * 2654435761) >>> 0;
  const nextRand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const pool: ColorId[] = [0, 1, 2, 3, 4, 5, 6];
  const secretCode: ColorId[] = [];

  if (!allowDuplicates) {
    const available = [...pool];
    for (let i = 0; i < 4; i++) {
      const idx = Math.floor(nextRand() * available.length);
      secretCode.push(available[idx]);
      available.splice(idx, 1);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      secretCode.push(pool[Math.floor(nextRand() * pool.length)]);
    }
  }

  const recommendedHintMode: HintMode = clamped <= 100 ? 'DIRECT' : 'INDIRECT';
  return { secretCode, recommendedHintMode };
}

export function generateRandomSecretCode(allowDuplicates = false): ColorId[] {
  const pool: ColorId[] = [0, 1, 2, 3, 4, 5, 6];
  if (!allowDuplicates) {
    const copy = [...pool];
    const result: ColorId[] = [];
    for (let i = 0; i < 4; i++) {
      const idx = Math.floor(Math.random() * copy.length);
      result.push(copy[idx]);
      copy.splice(idx, 1);
    }
    return result;
  }
  return [
    pool[Math.floor(Math.random() * 7)],
    pool[Math.floor(Math.random() * 7)],
    pool[Math.floor(Math.random() * 7)],
    pool[Math.floor(Math.random() * 7)],
  ];
}

/**
 * Evaluates a 4-color guess against the secret code under either DIRECT or INDIRECT hint rules.
 */
export function evaluateGuessRow(
  secret: ColorId[],
  guess: ColorId[],
  hintMode: HintMode
): FeedbackType[] {
  const result: FeedbackType[] = ['NONE', 'NONE', 'NONE', 'NONE'];
  const secretUsed = [false, false, false, false];
  const guessUsed = [false, false, false, false];

  // Pass 1: EXACT position & color match (Green LED)
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) {
      result[i] = 'EXACT';
      secretUsed[i] = true;
      guessUsed[i] = true;
    }
  }

  // Pass 2: MISPLACED color match (White LED)
  for (let i = 0; i < 4; i++) {
    if (guessUsed[i]) continue;
    for (let j = 0; j < 4; j++) {
      if (!secretUsed[j] && guess[i] === secret[j]) {
        result[i] = 'MISPLACED';
        secretUsed[j] = true;
        guessUsed[i] = true;
        break;
      }
    }
  }

  if (hintMode === 'DIRECT') {
    return result;
  }

  const priority: Record<FeedbackType, number> = {
    EXACT: 0,
    MISPLACED: 1,
    NONE: 2,
  };
  return [...result].sort((a, b) => priority[a] - priority[b]);
}

function feedbackEquals(a: FeedbackType[], b: FeedbackType[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Generates all possible 4-color codes (840 without duplicates, 2401 with duplicates)
 */
export function generateAllCandidateCodes(allowDuplicates: boolean): ColorId[][] {
  const colors: ColorId[] = [0, 1, 2, 3, 4, 5, 6];
  const candidates: ColorId[][] = [];

  for (const c0 of colors) {
    for (const c1 of colors) {
      if (!allowDuplicates && c1 === c0) continue;
      for (const c2 of colors) {
        if (!allowDuplicates && (c2 === c0 || c2 === c1)) continue;
        for (const c3 of colors) {
          if (!allowDuplicates && (c3 === c0 || c3 === c1 || c3 === c2)) continue;
          candidates.push([c0, c1, c2, c3]);
        }
      }
    }
  }
  return candidates;
}

/**
 * Step-by-step Logical Solver Assistant:
 * Filters all 840 (or 2401) candidate codes against submitted rows and extracts human-readable deductions.
 */
export function analyzeDeductionState(
  guesses: GuessRow[],
  hintMode: HintMode,
  allowDuplicates: boolean
): DeductionInsight {
  const submittedRows = guesses.filter(
    (g) => g.submitted && g.pegs.every((p) => p !== null)
  );
  const allCandidates = generateAllCandidateCodes(allowDuplicates);

  const validCandidates = allCandidates.filter((candidate) => {
    return submittedRows.every((row) => {
      const rowPegs = row.pegs as ColorId[];
      const simulatedFeedback = evaluateGuessRow(candidate, rowPegs, hintMode);
      return feedbackEquals(simulatedFeedback, row.feedback);
    });
  });

  const totalCandidatesRemaining = validCandidates.length;
  const sampleCandidates = validCandidates.slice(0, 6);

  // Determine guaranteed peg positions across all remaining valid candidates
  const guaranteedPegs: { slotIndex: number; colorId: ColorId; reason: string }[] = [];
  if (validCandidates.length > 0) {
    for (let slot = 0; slot < 4; slot++) {
      const firstColor = validCandidates[0][slot];
      const allAgree = validCandidates.every((c) => c[slot] === firstColor);
      if (allAgree) {
        guaranteedPegs.push({
          slotIndex: slot,
          colorId: firstColor,
          reason: `Position ${slot + 1} is mathematically locked to ${CONSOLE_COLORS[firstColor].name}.`,
        });
      }
    }
  }

  // Determine eliminated colors and confirmed present colors
  const eliminatedColors: ColorId[] = [];
  const confirmedPresentColors: ColorId[] = [];
  const colors: ColorId[] = [0, 1, 2, 3, 4, 5, 6];

  if (validCandidates.length > 0) {
    for (const col of colors) {
      const neverAppears = validCandidates.every((cand) => !cand.includes(col));
      const alwaysAppears = validCandidates.every((cand) => cand.includes(col));
      if (neverAppears) eliminatedColors.push(col);
      if (alwaysAppears) confirmedPresentColors.push(col);
    }
  }

  // Choose an informative next guess
  let suggestedGuess: ColorId[] = [0, 1, 2, 3];
  if (submittedRows.length === 0) {
    suggestedGuess = [0, 1, 2, 3];
  } else if (validCandidates.length > 0) {
    // Pick candidate from middle of remaining space for maximum entropy reduction
    suggestedGuess = validCandidates[Math.floor(validCandidates.length / 2)];
  }

  let headlineTip = '';
  if (submittedRows.length === 0) {
    headlineTip =
      'Start with 4 distinct colors (e.g., Red, Orange, Yellow, Green) to test more than half of the 7-color spectrum immediately.';
  } else if (totalCandidatesRemaining === 1) {
    headlineTip =
      'Only 1 combination satisfies all prior feedback LEDs! You have narrowed the code down completely.';
  } else if (guaranteedPegs.length > 0) {
    const firstLock = guaranteedPegs[0];
    headlineTip = `${firstLock.reason} Only ${totalCandidatesRemaining} possible codes remain.`;
  } else if (eliminatedColors.length > 0) {
    const names = eliminatedColors.map((c) => CONSOLE_COLORS[c].name.split(' ')[1]).join(', ');
    headlineTip = `You have ruled out ${names}. Focus on the ${7 - eliminatedColors.length} remaining active colors (${totalCandidatesRemaining} combinations left).`;
  } else {
    headlineTip = `${totalCandidatesRemaining} valid combinations match your feedback history. Try testing unplayed colors to narrow the pool.`;
  }

  return {
    totalCandidatesRemaining,
    sampleCandidates,
    guaranteedPegs,
    eliminatedColors,
    confirmedPresentColors,
    suggestedGuess,
    headlineTip,
  };
}
