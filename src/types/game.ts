export type ColorId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const TOTAL_GUESS_ROWS = 10;

export type FeedbackType = 'EXACT' | 'MISPLACED' | 'NONE';

export type HintMode = 'DIRECT' | 'INDIRECT';

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';

export type DuelWinRule = 'STEP_COUNT_FAIR' | 'FIRST_TO_FINISH';

export type GameMode = 'SOLO_CAMPAIGN' | 'QUICK_PLAY' | 'TIME_ATTACK' | 'MULTIPLAYER_DUEL';

export type ShellThemeId = 'CLASSIC_WHITE' | 'MATTE_BLACK' | 'RETRO_TEAL';

export interface ColorSpec {
  id: ColorId;
  name: string;
  shortKey: string;
  hex: string;
  topGradient: string;
  highlightHex: string;
  sideColor: string;
  glowRgba: string;
  textContrast: string;
  freqHz: number;
}

export const CONSOLE_COLORS: ColorSpec[] = [
  {
    id: 0,
    name: 'Crimson Red',
    shortKey: '1',
    hex: '#EF4444',
    topGradient: 'linear-gradient(135deg, #F87171 0%, #EF4444 50%, #DC2626 100%)',
    highlightHex: '#FCA5A5',
    sideColor: '#7F1D1D',
    glowRgba: 'rgba(239, 68, 68, 0.7)',
    textContrast: '#FFFFFF',
    freqHz: 440,
  },
  {
    id: 1,
    name: 'Signal Orange',
    shortKey: '2',
    hex: '#F97316',
    topGradient: 'linear-gradient(135deg, #FB923C 0%, #F97316 50%, #EA580C 100%)',
    highlightHex: '#FDBA74',
    sideColor: '#7C2D12',
    glowRgba: 'rgba(249, 115, 22, 0.7)',
    textContrast: '#FFFFFF',
    freqHz: 493.88,
  },
  {
    id: 2,
    name: 'Solar Yellow',
    shortKey: '3',
    hex: '#EAB308',
    topGradient: 'linear-gradient(135deg, #FACC15 0%, #EAB308 50%, #CA8A04 100%)',
    highlightHex: '#FEF08A',
    sideColor: '#713F12',
    glowRgba: 'rgba(234, 179, 8, 0.7)',
    textContrast: '#0F172A',
    freqHz: 554.37,
  },
  {
    id: 3,
    name: 'Emerald Green',
    shortKey: '4',
    hex: '#22C55E',
    topGradient: 'linear-gradient(135deg, #4ADE80 0%, #22C55E 50%, #16A34A 100%)',
    highlightHex: '#86EFAC',
    sideColor: '#14532D',
    glowRgba: 'rgba(34, 197, 94, 0.7)',
    textContrast: '#FFFFFF',
    freqHz: 587.33,
  },
  {
    id: 4,
    name: 'Electric Cyan',
    shortKey: '5',
    hex: '#06B6D4',
    topGradient: 'linear-gradient(135deg, #22D3EE 0%, #06B6D4 50%, #0891B2 100%)',
    highlightHex: '#A5F3FC',
    sideColor: '#164E63',
    glowRgba: 'rgba(6, 182, 212, 0.7)',
    textContrast: '#0F172A',
    freqHz: 659.25,
  },
  {
    id: 5,
    name: 'Cobalt Blue',
    shortKey: '6',
    hex: '#3B82F6',
    topGradient: 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 50%, #2563EB 100%)',
    highlightHex: '#93C5FD',
    sideColor: '#1E3A8A',
    glowRgba: 'rgba(59, 130, 246, 0.7)',
    textContrast: '#FFFFFF',
    freqHz: 739.99,
  },
  {
    id: 6,
    name: 'Violet Purple',
    shortKey: '7',
    hex: '#A855F7',
    topGradient: 'linear-gradient(135deg, #C084FC 0%, #A855F7 50%, #9333EA 100%)',
    highlightHex: '#E9D5FF',
    sideColor: '#581C87',
    glowRgba: 'rgba(168, 85, 247, 0.7)',
    textContrast: '#FFFFFF',
    freqHz: 830.61,
  },
];

export interface ShellThemeSpec {
  id: ShellThemeId;
  name: string;
  bodyGradient: string;
  bodyBorder: string;
  chassisSideColor: string;
  chassisShadowColor: string;
  bezelBg: string;
  bezelBorder: string;
  labelColor: string;
  subLabelColor: string;
  accentButtonGradient: string;
  accentButtonSide: string;
  accentText: string;
  secondaryButtonGradient: string;
  secondaryButtonSide: string;
  secondaryButtonText: string;
  studioBgClass: string;
}

export const SHELL_THEMES: Record<ShellThemeId, ShellThemeSpec> = {
  CLASSIC_WHITE: {
    id: 'CLASSIC_WHITE',
    name: 'Retro Grey',
    bodyGradient: 'linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 100%)',
    bodyBorder: '#475569',
    chassisSideColor: '#64748B',
    chassisShadowColor: 'rgba(15, 23, 42, 0.45)',
    bezelBg: 'linear-gradient(180deg, #0F172A 0%, #020617 100%)',
    bezelBorder: '#334155',
    labelColor: '#0F172A',
    subLabelColor: '#475569',
    accentButtonGradient: 'linear-gradient(180deg, #F97316 0%, #EA580C 100%)',
    accentButtonSide: '#9A3412',
    accentText: '#FFFFFF',
    secondaryButtonGradient: 'linear-gradient(180deg, #475569 0%, #334155 100%)',
    secondaryButtonSide: '#0F172A',
    secondaryButtonText: '#F8FAFC',
    studioBgClass: 'bg-slate-300 text-slate-900',
  },
  MATTE_BLACK: {
    id: 'MATTE_BLACK',
    name: 'Arcade Black',
    bodyGradient: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
    bodyBorder: '#475569',
    chassisSideColor: '#020617',
    chassisShadowColor: 'rgba(0, 0, 0, 0.65)',
    bezelBg: 'linear-gradient(180deg, #090D16 0%, #020617 100%)',
    bezelBorder: '#334155',
    labelColor: '#F8FAFC',
    subLabelColor: '#94A3B8',
    accentButtonGradient: 'linear-gradient(180deg, #FACC15 0%, #CA8A04 100%)',
    accentButtonSide: '#854D0E',
    accentText: '#0F172A',
    secondaryButtonGradient: 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
    secondaryButtonSide: '#020617',
    secondaryButtonText: '#F8FAFC',
    studioBgClass: 'bg-slate-950 text-slate-100',
  },
  RETRO_TEAL: {
    id: 'RETRO_TEAL',
    name: '8-Bit Teal',
    bodyGradient: 'linear-gradient(180deg, #14B8A6 0%, #0D9488 100%)',
    bodyBorder: '#115E59',
    chassisSideColor: '#134E4A',
    chassisShadowColor: 'rgba(13, 148, 136, 0.45)',
    bezelBg: 'linear-gradient(180deg, #042F2E 0%, #022C22 100%)',
    bezelBorder: '#0F766E',
    labelColor: '#FEF3C7',
    subLabelColor: '#CCFBF1',
    accentButtonGradient: 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)',
    accentButtonSide: '#881337',
    accentText: '#FFFFFF',
    secondaryButtonGradient: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 100%)',
    secondaryButtonSide: '#B45309',
    secondaryButtonText: '#0F172A',
    studioBgClass: 'bg-stone-300 text-slate-900',
  },
};

export interface GuessRow {
  pegs: (ColorId | null)[];
  feedback: FeedbackType[];
  submitted: boolean;
}

export interface MultiplayerPlayerInfo {
  id: string;
  name: string;
  connected: boolean;
  currentRow: number;
  solved: boolean;
  failed: boolean;
  solveSteps: number | null;
  solveTimeMs: number | null;
  rowHistory: FeedbackType[][];
}

export interface MultiplayerRoomState {
  code: string;
  hostId: string;
  status: 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
  difficulty: DifficultyLevel;
  hintMode: HintMode;
  allowDuplicates: boolean;
  winRule: DuelWinRule;
  roundNumber: number;
  startTimeMs: number | null;
  winnerId: string | 'TIE' | null;
  firstSolverId: string | null;
  targetStepsToBeat: number | null;
  players: MultiplayerPlayerInfo[];
  secretCode?: ColorId[];
}

export interface DeductionInsight {
  totalCandidatesRemaining: number;
  sampleCandidates: ColorId[][];
  guaranteedPegs: { slotIndex: number; colorId: ColorId; reason: string }[];
  eliminatedColors: ColorId[];
  confirmedPresentColors: ColorId[];
  suggestedGuess: ColorId[];
  headlineTip: string;
}

export interface SavedGameSnapshot {
  difficulty: DifficultyLevel;
  gameMode: 'SOLO_CAMPAIGN' | 'TIME_ATTACK';
  currentLevel: number;
  hintMode: HintMode;
  allowDuplicates: boolean;
  secretCode: ColorId[];
  guesses: GuessRow[];
  activeRowIndex: number;
  activeSlotIndex: number;
  gameStatus: 'PLAYING' | 'VICTORY' | 'DEFEAT';
  timeRemaining: number;
  savedAt: number;
}
