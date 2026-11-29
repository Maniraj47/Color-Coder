import React, { useState } from 'react';
import {
  ColorId,
  CONSOLE_COLORS,
  FeedbackType,
  GameMode,
  GuessRow,
  HintMode,
  MultiplayerRoomState,
  SHELL_THEMES,
  ShellThemeId,
} from '../types/game';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Lightbulb,
  Users,
  ChevronLeft,
  ChevronRight,
  Delete,
  Check,
  ShieldAlert,
  Sparkles,
  Timer,
  Eye,
} from 'lucide-react';

interface Console3DProps {
  shellTheme: ShellThemeId;
  gameMode: GameMode;
  hintMode: HintMode;
  currentLevel: number;
  secretCode: ColorId[];
  guesses: GuessRow[];
  activeRowIndex: number;
  activeSlotIndex: number;
  gameStatus: 'PLAYING' | 'VICTORY' | 'DEFEAT';
  timeRemaining: number;
  soundEnabled: boolean;
  colorBlindSymbols: boolean;
  rotateX: number;
  rotateY: number;
  multiplayerRoom: MultiplayerRoomState | null;
  localPlayerId: string;
  highlightedHintSlot: { row: number; slot: number } | null;
  onPressColorButton: (colorId: ColorId) => void;
  onSelectSlot: (slotIndex: number) => void;
  onMoveSlot: (delta: -1 | 1) => void;
  onClearActiveSlot: () => void;
  onSubmitGuess: () => void;
  onToggleHintMode: () => void;
  onChangeGameMode: (mode: GameMode) => void;
  onOpenSolver: () => void;
  onOpenMultiplayer: () => void;
  onRestartOrNext: () => void;
  onToggleSound: () => void;
  onChangeLevel: (delta: number) => void;
}

export const Console3D: React.FC<Console3DProps> = ({
  shellTheme,
  gameMode,
  hintMode,
  currentLevel,
  secretCode,
  guesses,
  activeRowIndex,
  activeSlotIndex,
  gameStatus,
  timeRemaining,
  soundEnabled,
  colorBlindSymbols,
  rotateX,
  rotateY,
  multiplayerRoom,
  localPlayerId,
  highlightedHintSlot,
  onPressColorButton,
  onSelectSlot,
  onMoveSlot,
  onClearActiveSlot,
  onSubmitGuess,
  onToggleHintMode,
  onChangeGameMode,
  onOpenSolver,
  onOpenMultiplayer,
  onRestartOrNext,
  onToggleSound,
  onChangeLevel,
}) => {
  const theme = SHELL_THEMES[shellTheme];
  const [pressedColorId, setPressedColorId] = useState<ColorId | null>(null);
  const [pressedControl, setPressedControl] = useState<string | null>(null);

  const currentGuess = guesses[activeRowIndex];
  const isRowComplete =
    gameStatus === 'PLAYING' &&
    currentGuess &&
    currentGuess.pegs.every((p) => p !== null);

  // Opponent telemetry in 2-Device Multiplayer Duel Mode
  const opponent = multiplayerRoom?.players.find((p) => p.id !== localPlayerId) || null;
  const localMultiplayerPlayer =
    multiplayerRoom?.players.find((p) => p.id === localPlayerId) || null;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const triggerColorPress = (colorId: ColorId) => {
    setPressedColorId(colorId);
    onPressColorButton(colorId);
    window.setTimeout(() => {
      setPressedColorId((prev) => (prev === colorId ? null : prev));
    }, 130);
  };

  const triggerControlPress = (id: string, cb: () => void) => {
    setPressedControl(id);
    cb();
    window.setTimeout(() => {
      setPressedControl((prev) => (prev === id ? null : prev));
    }, 130);
  };

  const renderFeedbackPip = (fb: FeedbackType, idx: number, submitted: boolean) => {
    if (!submitted) {
      return (
        <div
          key={idx}
          className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-slate-900/90 border border-slate-800/80 led-socket-unlit transition-all duration-200"
        />
      );
    }

    if (fb === 'EXACT') {
      return (
        <div
          key={idx}
          title="Exact Match (Correct Color & Position)"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #86EFAC 0%, #22C55E 60%, #15803D 100%)',
            boxShadow: '0 0 8px rgba(34, 197, 94, 0.9), inset 0 1px 2px rgba(255,255,255,0.6)',
          }}
          className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full transition-all duration-300 scale-105"
        />
      );
    }

    if (fb === 'MISPLACED') {
      return (
        <div
          key={idx}
          title="Color Match (Correct Color, Wrong Position)"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #E2E8F0 65%, #94A3B8 100%)',
            boxShadow: '0 0 7px rgba(248, 250, 252, 0.85), inset 0 1px 2px rgba(255,255,255,0.9)',
          }}
          className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full transition-all duration-300"
        />
      );
    }

    return (
      <div
        key={idx}
        title="No Match"
        className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-slate-950 border border-slate-800/90 opacity-60 transition-all duration-300"
      />
    );
  };

  return (
    <div className="perspective-stage flex items-center justify-center w-full h-full px-2 py-1 sm:p-4">
      {/* Main 3D Handheld Console Chassis */}
      <div
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          background: theme.bodyGradient,
          borderColor: theme.bodyBorder,
          boxShadow: `
            0 10px 0 ${theme.chassisSideColor},
            0 18px 28px -4px ${theme.chassisShadowColor},
            0 32px 60px -12px rgba(0, 0, 0, 0.55),
            inset 0 2px 3px rgba(255, 255, 255, 0.65),
            inset 0 -3px 6px rgba(0, 0, 0, 0.22)
          `,
        }}
        className="preserve-3d relative w-full max-w-[395px] sm:max-w-[435px] rounded-[34px] sm:rounded-[42px] border-2 px-3.5 pt-3 pb-3.5 sm:px-5 sm:pt-4 sm:pb-5 transition-transform duration-150 ease-out flex flex-col justify-between max-h-[calc(100dvh-64px)] sm:max-h-[calc(100dvh-84px)]"
      >
        {/* Subtle Physical Corner Screws / Industrial Mold Indentations */}
        <div className="pointer-events-none absolute top-3.5 left-4 h-2 w-2 rounded-full bg-black/15 shadow-inner" />
        <div className="pointer-events-none absolute top-3.5 right-4 h-2 w-2 rounded-full bg-black/15 shadow-inner" />
        <div className="pointer-events-none absolute bottom-4 left-4 h-2 w-2 rounded-full bg-black/15 shadow-inner" />
        <div className="pointer-events-none absolute bottom-4 right-4 h-2 w-2 rounded-full bg-black/15 shadow-inner" />

        {/* TOP HARDWARE HEADER: Tele Mode Selector, Brand Moulding & Hardware Switches */}
        <div className="flex items-center justify-between gap-1.5 mb-2 px-1">
          {/* Physical Mode Selector Switch (Solo / Time / 2P Link) */}
          <div className="flex items-center bg-black/15 p-0.5 rounded-xl border border-black/10 shadow-inner">
            <button
              type="button"
              onClick={() => onChangeGameMode('SOLO_CAMPAIGN')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-display font-bold tracking-tight transition-all whitespace-nowrap shrink-0 ${
                gameMode === 'SOLO_CAMPAIGN' || gameMode === 'QUICK_PLAY'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-current opacity-70 hover:opacity-100'
              }`}
              style={{
                color:
                  gameMode === 'SOLO_CAMPAIGN' || gameMode === 'QUICK_PLAY'
                    ? '#FFFFFF'
                    : theme.labelColor,
              }}
            >
              SOLO
            </button>
            <button
              type="button"
              onClick={() => onChangeGameMode('TIME_ATTACK')}
              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-display font-bold tracking-tight transition-all whitespace-nowrap shrink-0 ${
                gameMode === 'TIME_ATTACK'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'opacity-70 hover:opacity-100'
              }`}
              style={{
                color: gameMode === 'TIME_ATTACK' ? '#0F172A' : theme.labelColor,
              }}
            >
              TIMER
            </button>
            <button
              type="button"
              onClick={onOpenMultiplayer}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-display font-bold tracking-tight transition-all whitespace-nowrap shrink-0 ${
                gameMode === 'MULTIPLAYER_DUEL'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'opacity-75 hover:opacity-100'
              }`}
              style={{
                color: gameMode === 'MULTIPLAYER_DUEL' ? '#FFFFFF' : theme.labelColor,
              }}
            >
              <Users className="w-3 h-3" />
              <span>2P CODE</span>
            </button>
          </div>

          {/* Center Silk-Screened Chassis Brand Mark */}
          <div className="hidden xs:flex flex-col items-center">
            <span
              style={{ color: theme.labelColor }}
              className="font-display text-[11px] sm:text-xs font-extrabold tracking-widest uppercase"
            >
              SUPER DECODER
            </span>
          </div>

          {/* Right Side Physical Hint Mode Rocker & Audio Mute Switch */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleHintMode}
              title={
                hintMode === 'DIRECT'
                  ? 'Direct Hints: Each LED aligns 1-to-1 with its slot position'
                  : 'Indirect Hints: LEDs show total Green & White hits without position'
              }
              style={{
                background: theme.secondaryButtonGradient,
                boxShadow: `0 2px 0 ${theme.secondaryButtonSide}`,
                color: theme.secondaryButtonText,
              }}
              className="px-2 py-1 rounded-lg text-[10px] font-display font-bold tracking-tight active:translate-y-0.5 transition-all whitespace-nowrap shrink-0"
            >
              {hintMode === 'DIRECT' ? 'HINT: 1:1' : 'HINT: MIX'}
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute console audio' : 'Unmute console audio'}
              style={{
                background: theme.secondaryButtonGradient,
                boxShadow: `0 2px 0 ${theme.secondaryButtonSide}`,
                color: theme.secondaryButtonText,
              }}
              className="p-1.5 rounded-lg active:translate-y-0.5 transition-all"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* B. PHYSICAL RECESSED DIGITAL DISPLAY SCREEN */}
        <div
          style={{
            background: theme.bezelBg,
            borderColor: theme.bezelBorder,
          }}
          className="screen-recess-well led-matrix-pattern relative rounded-[22px] sm:rounded-[26px] border-2 p-2.5 sm:p-3.5 flex flex-col justify-between overflow-hidden"
        >
          {/* Subtle top glass reflection sheen */}
          <div
            className="pointer-events-none absolute -top-12 -left-12 w-48 h-28 bg-white/[0.03] rotate-12 rounded-full blur-md"
            aria-hidden="true"
          />

          {/* Top 7-Segment Telemetry Bar + Secret Code Vault */}
          <div className="flex items-center justify-between gap-2 pb-2 mb-1.5 border-b border-slate-800/90">
            {/* Left: Digital 7-Segment Level / Room / Timer Readout */}
            <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-800/90 rounded-xl px-2.5 py-1.5 shadow-inner">
              {gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom ? (
                <button
                  type="button"
                  onClick={onOpenMultiplayer}
                  className="flex flex-col text-left"
                >
                  <span className="text-[9px] font-mono-tabular text-orange-400 tracking-wider uppercase">
                    ROOM CODE
                  </span>
                  <span className="text-xs sm:text-sm font-mono-tabular font-extrabold text-amber-300 tracking-widest">
                    {multiplayerRoom.code}
                  </span>
                </button>
              ) : gameMode === 'TIME_ATTACK' ? (
                <div className="flex items-center gap-1.5">
                  <Timer className="w-3.5 h-3.5 text-amber-400" />
                  <div className="flex flex-col">
                    <span className="text-[9px] font-mono-tabular text-slate-400 uppercase">
                      TIME LEFT
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-mono-tabular font-extrabold ${
                        timeRemaining <= 20 ? 'text-red-400' : 'text-amber-300'
                      }`}
                    >
                      {formatTimer(timeRemaining)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeLevel(-1)}
                    aria-label="Previous Level"
                    className="p-0.5 text-slate-400 hover:text-white transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex flex-col items-center min-w-[54px]">
                    <span className="text-[8px] font-mono-tabular text-slate-400 uppercase tracking-wider">
                      LEVEL / 600
                    </span>
                    <span className="text-xs sm:text-sm font-mono-tabular font-extrabold text-emerald-400 tracking-widest">
                      {String(currentLevel).padStart(3, '0')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeLevel(1)}
                    aria-label="Next Level"
                    className="p-0.5 text-slate-400 hover:text-white transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Center/Right: Four Secret-Code Vault Positions */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-950/90 border border-slate-800/90 rounded-xl px-2.5 py-1.5 shadow-inner">
              <span className="text-[9px] font-mono-tabular text-slate-400 uppercase tracking-wider mr-0.5 hidden xs:inline">
                CODE
              </span>
              {[0, 1, 2, 3].map((slotIdx) => {
                const isRevealed = gameStatus === 'VICTORY' || gameStatus === 'DEFEAT';
                const secretColorId = secretCode[slotIdx];
                const spec =
                  isRevealed && secretColorId !== undefined
                    ? CONSOLE_COLORS[secretColorId]
                    : null;

                return (
                  <div
                    key={slotIdx}
                    style={
                      spec
                        ? {
                            background: spec.topGradient,
                            boxShadow: `0 0 10px ${spec.glowRgba}, inset 0 1px 2px rgba(255,255,255,0.65)`,
                          }
                        : undefined
                    }
                    className={`h-6 w-6 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold transition-all duration-300 ${
                      spec
                        ? 'scale-105 border border-white/40'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 led-socket-unlit'
                    }`}
                  >
                    {spec ? (
                      colorBlindSymbols ? (
                        <span style={{ color: spec.textContrast }}>{spec.symbol}</span>
                      ) : null
                    ) : (
                      <span>?</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* LIVE 2-DEVICE MULTIPLAYER OPPONENT PROGRESS STRIP (When in 2P Duel Mode) */}
          {gameMode === 'MULTIPLAYER_DUEL' && (
            <div className="mb-1.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-orange-500/30 flex items-center justify-between text-[10px] font-mono-tabular">
              {multiplayerRoom ? (
                opponent ? (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span className="text-orange-400 font-bold">VS {opponent.name.toUpperCase()}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-300">ROW {opponent.currentRow}/7</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {opponent.rowHistory.length > 0 ? (
                        opponent.rowHistory[opponent.rowHistory.length - 1].map((fb, i) => (
                          <span
                            key={i}
                            className={`inline-block w-2 h-2 rounded-full ${
                              fb === 'EXACT'
                                ? 'bg-emerald-400'
                                : fb === 'MISPLACED'
                                ? 'bg-white'
                                : 'bg-slate-800'
                            }`}
                          />
                        ))
                      ) : (
                        <span className="text-slate-400">THINKING...</span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-amber-300">
                      WAITING FOR 2ND DEVICE (CODE: {multiplayerRoom.code})
                    </span>
                    <button
                      type="button"
                      onClick={onOpenMultiplayer}
                      className="text-orange-400 underline font-bold ml-2"
                    >
                      SHARE
                    </button>
                  </div>
                )
              ) : (
                <div className="flex items-center justify-between w-full">
                  <span className="text-slate-300">CONNECT 2 PHONES OR LAPTOPS WITH A CODE</span>
                  <button
                    type="button"
                    onClick={onOpenMultiplayer}
                    className="text-orange-400 underline font-bold"
                  >
                    OPEN LINK
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SEVEN GUESSING ROWS MATRIX */}
          <div className="flex flex-col gap-1 sm:gap-1.5 my-0.5">
            {guesses.map((row, rowIdx) => {
              const isCurrentRow = gameStatus === 'PLAYING' && rowIdx === activeRowIndex;
              const isPastRow = row.submitted;

              return (
                <div
                  key={rowIdx}
                  className={`flex items-center justify-between px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl border transition-all duration-200 ${
                    isCurrentRow
                      ? 'bg-slate-900/95 border-sky-500/50 shadow-[0_0_12px_rgba(14,165,233,0.15)]'
                      : isPastRow
                      ? 'bg-slate-950/60 border-slate-800/80'
                      : 'bg-slate-950/35 border-slate-900/70 opacity-65'
                  }`}
                >
                  {/* Attempt Index Number (01 - 07) */}
                  <div className="w-6 flex items-center">
                    <span
                      className={`font-mono-tabular text-[11px] sm:text-xs font-bold ${
                        isCurrentRow
                          ? 'text-sky-400'
                          : isPastRow
                          ? 'text-slate-400'
                          : 'text-slate-600'
                      }`}
                    >
                      0{rowIdx + 1}
                    </span>
                  </div>

                  {/* 4 Secret-Code Guessing Peg Positions */}
                  <div className="flex items-center gap-2 sm:gap-3">
                    {row.pegs.map((pegColorId, slotIdx) => {
                      const spec = pegColorId !== null ? CONSOLE_COLORS[pegColorId] : null;
                      const isActiveSlot = isCurrentRow && slotIdx === activeSlotIndex;
                      const isHintHighlighted =
                        highlightedHintSlot?.row === rowIdx &&
                        highlightedHintSlot?.slot === slotIdx;

                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          disabled={!isCurrentRow}
                          onClick={() => isCurrentRow && onSelectSlot(slotIdx)}
                          aria-label={`Row ${rowIdx + 1} Slot ${slotIdx + 1}`}
                          style={
                            spec
                              ? {
                                  background: spec.topGradient,
                                  boxShadow: `0 0 10px ${spec.glowRgba}, inset 0 1px 2px rgba(255,255,255,0.65)`,
                                }
                              : undefined
                          }
                          className={`relative h-6 w-6 sm:h-7 sm:w-7 rounded-full flex items-center justify-center transition-all duration-150 ${
                            spec
                              ? 'border border-white/40 scale-100'
                              : 'bg-slate-950 led-socket-unlit border border-slate-800'
                          } ${
                            isActiveSlot
                              ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-950 scale-110'
                              : ''
                          } ${
                            isHintHighlighted
                              ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950'
                              : ''
                          }`}
                        >
                          {spec && colorBlindSymbols && (
                            <span
                              style={{ color: spec.textContrast }}
                              className="text-[11px] font-bold leading-none"
                            >
                              {spec.symbol}
                            </span>
                          )}
                          {!spec && isActiveSlot && (
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-400/80" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback Indicator LEDs (4 LEDs per row) */}
                  <div
                    className={`flex items-center ${
                      hintMode === 'DIRECT'
                        ? 'gap-1.5 sm:gap-2 px-1'
                        : 'grid grid-cols-2 gap-1 px-2'
                    }`}
                  >
                    {row.feedback.map((fb, fbIdx) =>
                      renderFeedbackPip(fb, fbIdx, row.submitted)
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Screen Status Bar: Remaining Attempts & Active Game Alerts */}
          <div className="mt-1 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular">
            {gameStatus === 'PLAYING' ? (
              <>
                <span className="text-slate-400">
                  ATTEMPTS LEFT:{' '}
                  <strong className="text-sky-400">{7 - activeRowIndex}</strong>
                </span>
                <span className="text-slate-400">
                  GREEN = EXACT · WHITE = SHIFT
                </span>
              </>
            ) : gameStatus === 'VICTORY' ? (
              <div className="flex items-center justify-between w-full">
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom
                    ? multiplayerRoom.winnerId === localPlayerId
                      ? 'YOU WON THE DUEL!'
                      : 'CODE DECODED!'
                    : `CODE CRACKED IN ${activeRowIndex + 1} STEPS!`}
                </span>
                <button
                  type="button"
                  onClick={onRestartOrNext}
                  className="px-2.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 transition-colors"
                >
                  {gameMode === 'SOLO_CAMPAIGN' ? 'NEXT LVL' : 'PLAY AGAIN'}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <span className="text-red-400 font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {gameMode === 'MULTIPLAYER_DUEL' &&
                  multiplayerRoom &&
                  multiplayerRoom.winnerId &&
                  multiplayerRoom.winnerId !== localPlayerId &&
                  multiplayerRoom.winnerId !== 'TIE'
                    ? `${opponent?.name || 'OPPONENT'} CRACKED IT FIRST!`
                    : 'DECODE FAILED — CODE REVEALED'}
                </span>
                <button
                  type="button"
                  onClick={onRestartOrNext}
                  className="px-2.5 py-0.5 rounded bg-red-500 text-white font-bold hover:bg-red-400 transition-colors"
                >
                  RETRY
                </button>
              </div>
            )}
          </div>
        </div>

        {/* C. PHYSICAL 3D COLOUR BUTTONS & TACTILE HARDWARE CONTROLS */}
        <div className="mt-2.5 sm:mt-3.5 flex flex-col gap-2.5">
          {/* 7 Circular Physical 3D Colour Buttons Arranged in Console Dual-Arc Layout */}
          <div className="bg-black/[0.06] rounded-2xl p-2 sm:p-2.5 border border-black/10 shadow-inner">
            {/* Top Row: 4 Physical Circular Color Buttons */}
            <div className="grid grid-cols-4 gap-2 sm:gap-3 justify-items-center mb-2">
              {CONSOLE_COLORS.slice(0, 4).map((color) => {
                const isPressed = pressedColorId === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => triggerColorPress(color.id)}
                    aria-label={`Color ${color.name} (Shortcut ${color.shortKey})`}
                    style={{
                      background: color.topGradient,
                      transform: isPressed ? 'translateY(3px)' : 'translateY(0px)',
                      boxShadow: isPressed
                        ? `0 1px 0 ${color.sideColor}, 0 2px 4px rgba(0,0,0,0.35), inset 0 2px 4px rgba(0,0,0,0.25)`
                        : `0 5px 0 ${color.sideColor}, 0 8px 14px rgba(0,0,0,0.38), inset 0 2px 3px rgba(255,255,255,0.65)`,
                    }}
                    className="relative h-12 w-12 sm:h-13 sm:w-13 rounded-full border border-white/30 flex flex-col items-center justify-center transition-all duration-75 cursor-pointer select-none"
                  >
                    {/* Specular top dome highlight */}
                    <span className="pointer-events-none absolute top-1.5 left-2.5 w-4 h-2 rounded-full bg-white/35 blur-[0.5px]" />
                    <span
                      style={{ color: color.textContrast }}
                      className="font-mono-tabular text-xs sm:text-sm font-extrabold drop-shadow-sm"
                    >
                      {colorBlindSymbols ? color.symbol : color.shortKey}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Row: 3 Physical Circular Color Buttons Centered */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-[270px] sm:max-w-[300px] mx-auto justify-items-center">
              {CONSOLE_COLORS.slice(4, 7).map((color) => {
                const isPressed = pressedColorId === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => triggerColorPress(color.id)}
                    aria-label={`Color ${color.name} (Shortcut ${color.shortKey})`}
                    style={{
                      background: color.topGradient,
                      transform: isPressed ? 'translateY(3px)' : 'translateY(0px)',
                      boxShadow: isPressed
                        ? `0 1px 0 ${color.sideColor}, 0 2px 4px rgba(0,0,0,0.35), inset 0 2px 4px rgba(0,0,0,0.25)`
                        : `0 5px 0 ${color.sideColor}, 0 8px 14px rgba(0,0,0,0.38), inset 0 2px 3px rgba(255,255,255,0.65)`,
                    }}
                    className="relative h-12 w-12 sm:h-13 sm:w-13 rounded-full border border-white/30 flex flex-col items-center justify-center transition-all duration-75 cursor-pointer select-none"
                  >
                    <span className="pointer-events-none absolute top-1.5 left-2.5 w-4 h-2 rounded-full bg-white/35 blur-[0.5px]" />
                    <span
                      style={{ color: color.textContrast }}
                      className="font-mono-tabular text-xs sm:text-sm font-extrabold drop-shadow-sm"
                    >
                      {colorBlindSymbols ? color.symbol : color.shortKey}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Physical Action Deck: Slot Rocker, Clear, Logical Hint, and Submit Enter Trigger */}
          <div className="grid grid-cols-12 gap-2 items-center">
            {/* Slot Left / Right & Clear Rocker Buttons (5 cols) */}
            <div className="col-span-5 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => triggerControlPress('LEFT', () => onMoveSlot(-1))}
                aria-label="Previous Slot"
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'LEFT' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'LEFT'
                      ? `0 1px 0 ${theme.secondaryButtonSide}`
                      : `0 4px 0 ${theme.secondaryButtonSide}, 0 6px 10px rgba(0,0,0,0.25)`,
                }}
                className="h-11 rounded-xl flex items-center justify-center border border-white/15 transition-all duration-75"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => triggerControlPress('RIGHT', () => onMoveSlot(1))}
                aria-label="Next Slot"
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'RIGHT' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'RIGHT'
                      ? `0 1px 0 ${theme.secondaryButtonSide}`
                      : `0 4px 0 ${theme.secondaryButtonSide}, 0 6px 10px rgba(0,0,0,0.25)`,
                }}
                className="h-11 rounded-xl flex items-center justify-center border border-white/15 transition-all duration-75"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => triggerControlPress('CLEAR', onClearActiveSlot)}
                aria-label="Clear Slot"
                title="Clear active slot (Backspace)"
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'CLEAR' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'CLEAR'
                      ? `0 1px 0 ${theme.secondaryButtonSide}`
                      : `0 4px 0 ${theme.secondaryButtonSide}, 0 6px 10px rgba(0,0,0,0.25)`,
                }}
                className="h-11 rounded-xl flex items-center justify-center border border-white/15 transition-all duration-75"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>

            {/* Logical Solver / Hint Hardware Button (3 cols) */}
            <div className="col-span-3">
              <button
                type="button"
                onClick={() => triggerControlPress('HINT', onOpenSolver)}
                title="Open Logical Solver & Step-by-Step Hint (Key: H)"
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'HINT' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'HINT'
                      ? `0 1px 0 ${theme.secondaryButtonSide}`
                      : `0 4px 0 ${theme.secondaryButtonSide}, 0 6px 10px rgba(0,0,0,0.25)`,
                }}
                className="w-full h-11 rounded-xl flex items-center justify-center gap-1 border border-white/15 font-display text-xs font-bold tracking-tight transition-all duration-75 whitespace-nowrap shrink-0"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>HINT</span>
              </button>
            </div>

            {/* Primary Raised Submit / Next Trigger Button (4 cols) */}
            <div className="col-span-4">
              {gameStatus === 'PLAYING' ? (
                <button
                  type="button"
                  onClick={() => triggerControlPress('SUBMIT', onSubmitGuess)}
                  disabled={!isRowComplete}
                  title="Submit 4-color guess (Key: Enter)"
                  style={{
                    background: theme.accentButtonGradient,
                    color: theme.accentText,
                    transform:
                      pressedControl === 'SUBMIT'
                        ? 'translateY(3px)'
                        : 'translateY(0px)',
                    boxShadow:
                      pressedControl === 'SUBMIT'
                        ? `0 1px 0 ${theme.accentButtonSide}`
                        : `0 4px 0 ${theme.accentButtonSide}, 0 8px 14px rgba(0,0,0,0.3)`,
                  }}
                  className={`w-full h-11 rounded-xl flex items-center justify-center gap-1.5 border border-white/25 font-display text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-75 whitespace-nowrap shrink-0 ${
                    !isRowComplete ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3] shrink-0" />
                  <span>ENTER</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => triggerControlPress('NEXT', onRestartOrNext)}
                  style={{
                    background: theme.accentButtonGradient,
                    color: theme.accentText,
                    boxShadow: `0 4px 0 ${theme.accentButtonSide}, 0 8px 14px rgba(0,0,0,0.3)`,
                  }}
                  className="w-full h-11 rounded-xl flex items-center justify-center gap-1 border border-white/25 font-display text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-75 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                  <span>{gameStatus === 'VICTORY' && gameMode === 'SOLO_CAMPAIGN' ? 'NEXT' : 'RESET'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
