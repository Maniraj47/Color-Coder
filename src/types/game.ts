export type ColorId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const TOTAL_GUESS_ROWS = 10;

export type FeedbackType = 'EXACT' | 'MISPLACED' | 'NONE';

export type HintMode = 'DIRECT' | 'INDIRECT';

export type GameMode = 'SOLO_CAMPAIGN' | 'QUICK_PLAY' | 'TIME_ATTACK' | 'MULTIPLAYER_DUEL';

export type ShellThemeId = 'CLASSIC_WHITE' | 'MATTE_BLACK' | 'RETRO_TEAL';

export interface ColorSpec {
  id: ColorId;
  name: string;
  shortKey: string;
  symbol: string;
  hex: string;
  topGradient: string;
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
    symbol: '●',
    hex: '#EF4444',
    topGradient: 'radial-gradient(circle at 35% 30%, #FCA5A5 0%, #EF4444 48%, #B91C1C 100%)',
    sideColor: '#7F1D1D',
    glowRgba: 'rgba(239, 68, 68, 0.65)',
    textContrast: '#FFFFFF',
    freqHz: 440,
  },
  {
    id: 1,
    name: 'Signal Orange',
    shortKey: '2',
    symbol: '▲',
    hex: '#F97316',
    topGradient: 'radial-gradient(circle at 35% 30%, #FDBA74 0%, #F97316 48%, #C2410C 100%)',
    sideColor: '#7C2D12',
    glowRgba: 'rgba(249, 115, 22, 0.65)',
    textContrast: '#FFFFFF',
    freqHz: 493.88,
  },
  {
    id: 2,
    name: 'Solar Yellow',
    shortKey: '3',
    symbol: '■',
    hex: '#EAB308',
    topGradient: 'radial-gradient(circle at 35% 30%, #FEF08A 0%, #EAB308 48%, #A16207 100%)',
    sideColor: '#713F12',
    glowRgba: 'rgba(234, 179, 8, 0.65)',
    textContrast: '#1E293B',
    freqHz: 554.37,
  },
  {
    id: 3,
    name: 'Emerald Green',
    shortKey: '4',
    symbol: '◆',
    hex: '#22C55E',
    topGradient: 'radial-gradient(circle at 35% 30%, #86EFAC 0%, #22C55E 48%, #15803D 100%)',
    sideColor: '#14532D',
    glowRgba: 'rgba(34, 197, 94, 0.65)',
    textContrast: '#FFFFFF',
    freqHz: 587.33,
  },
  {
    id: 4,
    name: 'Electric Cyan',
    shortKey: '5',
    symbol: '★',
    hex: '#06B6D4',
    topGradient: 'radial-gradient(circle at 35% 30%, #A5F3FC 0%, #06B6D4 48%, #0E7490 100%)',
    sideColor: '#164E63',
    glowRgba: 'rgba(6, 182, 212, 0.65)',
    textContrast: '#0F172A',
    freqHz: 659.25,
  },
  {
    id: 5,
    name: 'Cobalt Blue',
    shortKey: '6',
    symbol: '✚',
    hex: '#3B82F6',
    topGradient: 'radial-gradient(circle at 35% 30%, #93C5FD 0%, #3B82F6 48%, #1D4ED8 100%)',
    sideColor: '#1E3A8A',
    glowRgba: 'rgba(59, 130, 246, 0.65)',
    textContrast: '#FFFFFF',
    freqHz: 739.99,
  },
  {
    id: 6,
    name: 'Violet Purple',
    shortKey: '7',
    symbol: '⬢',
    hex: '#A855F7',
    topGradient: 'radial-gradient(circle at 35% 30%, #D8B4FE 0%, #A855F7 48%, #7E22CE 100%)',
    sideColor: '#581C87',
    glowRgba: 'rgba(168, 85, 247, 0.65)',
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
    name: 'Classic White',
    bodyGradient: 'linear-gradient(155deg, #FFFFFF 0%, #F1F5F9 52%, #E2E8F0 100%)',
    bodyBorder: '#CBD5E1',
    chassisSideColor: '#94A3B8',
    chassisShadowColor: 'rgba(15, 23, 42, 0.35)',
    bezelBg: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
    bezelBorder: '#334155',
    labelColor: '#1E293B',
    subLabelColor: '#64748B',
    accentButtonGradient: 'linear-gradient(180deg, #FB923C 0%, #EA580C 100%)',
    accentButtonSide: '#9A3412',
    accentText: '#FFFFFF',
    secondaryButtonGradient: 'linear-gradient(180deg, #475569 0%, #1E293B 100%)',
    secondaryButtonSide: '#0F172A',
    secondaryButtonText: '#F8FAFC',
    studioBgClass: 'bg-slate-200 text-slate-900',
  },
  MATTE_BLACK: {
    id: 'MATTE_BLACK',
    name: 'Stealth Matte',
    bodyGradient: 'linear-gradient(155deg, #334155 0%, #1E293B 50%, #0F172A 100%)',
    bodyBorder: '#475569',
    chassisSideColor: '#020617',
    chassisShadowColor: 'rgba(0, 0, 0, 0.6)',
    bezelBg: 'linear-gradient(180deg, #090D16 0%, #020617 100%)',
    bezelBorder: '#1E293B',
    labelColor: '#F8FAFC',
    subLabelColor: '#94A3B8',
    accentButtonGradient: 'linear-gradient(180deg, #FACC15 0%, #CA8A04 100%)',
    accentButtonSide: '#854D0E',
    accentText: '#0F172A',
    secondaryButtonGradient: 'linear-gradient(180deg, #475569 0%, #334155 100%)',
    secondaryButtonSide: '#0F172A',
    secondaryButtonText: '#F8FAFC',
    studioBgClass: 'bg-slate-900 text-slate-100',
  },
  RETRO_TEAL: {
    id: 'RETRO_TEAL',
    name: 'Retro Teal',
    bodyGradient: 'linear-gradient(155deg, #2DD4BF 0%, #0D9488 55%, #0F766E 100%)',
    bodyBorder: '#5EEAD4',
    chassisSideColor: '#115E59',
    chassisShadowColor: 'rgba(13, 148, 136, 0.35)',
    bezelBg: 'linear-gradient(180deg, #134E4A 0%, #042F2E 100%)',
    bezelBorder: '#0F766E',
    labelColor: '#FEF3C7',
    subLabelColor: '#CCFBF1',
    accentButtonGradient: 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)',
    accentButtonSide: '#881337',
    accentText: '#FFFFFF',
    secondaryButtonGradient: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 100%)',
    secondaryButtonSide: '#B45309',
    secondaryButtonText: '#1E293B',
    studioBgClass: 'bg-stone-200 text-slate-900',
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
  solveTimeMs: number | null;
  rowHistory: FeedbackType[][];
}

export interface MultiplayerRoomState {
  code: string;
  hostId: string;
  status: 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
  hintMode: HintMode;
  allowDuplicates: boolean;
  roundNumber: number;
  startTimeMs: number | null;
  winnerId: string | 'TIE' | null;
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
