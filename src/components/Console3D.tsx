import React, { useState } from 'react';
import {
  ColorId,
  CONSOLE_COLORS,
  DifficultyLevel,
  FeedbackType,
  GameMode,
  GuessRow,
  HintMode,
  MultiplayerRoomState,
  SHELL_THEMES,
  ShellThemeId,
  TOTAL_GUESS_ROWS,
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
  Lock,
  Home,
} from 'lucide-react';

interface Console3DProps {
  shellTheme: ShellThemeId;
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  hintMode: HintMode;
  currentLevel: number;
  secretCode: ColorId[];
  guesses: GuessRow[];
  activeRowIndex: number;
  activeSlotIndex: number;
  gameStatus: 'PLAYING' | 'VICTORY' | 'DEFEAT';
  timeRemaining: number;
  soundEnabled: boolean;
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
  onChangeDifficulty: (diff: DifficultyLevel) => void;
  onOpenSolver: () => void;
  onOpenMultiplayer: () => void;
  onOpenTitleMenu: () => void;
  onRestartOrNext: () => void;
  onToggleSound: () => void;
  onChangeLevel: (delta: number) => void;
}

export const Console3D: React.FC<Console3DProps> = ({
  shellTheme,
  gameMode,
  difficulty,
  hintMode,
  currentLevel,
  secretCode,
  guesses,
  activeRowIndex,
  activeSlotIndex,
  gameStatus,
  timeRemaining,
  soundEnabled,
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
  onChangeDifficulty,
  onOpenSolver,
  onOpenMultiplayer,
  onOpenTitleMenu,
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

  const isMultiplayerMode = gameMode === 'MULTIPLAYER_DUEL';

  // Opponent & Local telemetry in 2-Device Multiplayer Duel Mode
  const opponent = multiplayerRoom?.players.find((p) => p.id !== localPlayerId) || null;
  const localMpPlayer =
    multiplayerRoom?.players.find((p) => p.id === localPlayerId) || null;

  // Under STEP_COUNT_FAIR, Player A may have solved first and is waiting for Player B to finish their chance
  const isWaitingForOpponentFairChance =
    isMultiplayerMode &&
    multiplayerRoom?.status === 'RACING' &&
    localMpPlayer?.solved === true;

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
    }, 110);
  };

  const triggerControlPress = (id: string, cb: () => void) => {
    setPressedControl(id);
    cb();
    window.setTimeout(() => {
      setPressedControl((prev) => (prev === id ? null : prev));
    }, 110);
  };

  const cycleDifficulty = () => {
    if (isMultiplayerMode && multiplayerRoom) return;
    const order: DifficultyLevel[] = ['EASY', 'MEDIUM', 'HARD'];
    const next = order[(order.indexOf(difficulty) + 1) % order.length];
    onChangeDifficulty(next);
  };

  const renderFeedbackPip = (fb: FeedbackType, idx: number, submitted: boolean) => {
    if (!submitted) {
      return (
        <div
          key={idx}
          className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 rounded-none bg-slate-900 border border-slate-800 led-socket-unlit"
        />
      );
    }

    if (fb === 'EXACT') {
      return (
        <div
          key={idx}
          title="Exact Match (Correct Color & Position)"
          style={{
            background: '#22C55E',
            boxShadow: '0 0 8px rgba(34, 197, 94, 0.9), inset 2px 2px 0 #86EFAC',
          }}
          className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 rounded-none border border-black"
        />
      );
    }

    if (fb === 'MISPLACED') {
      return (
        <div
          key={idx}
          title="Color Match (Correct Color, Wrong Position)"
          style={{
            background: '#F8FAFC',
            boxShadow: '0 0 6px rgba(248, 250, 252, 0.8), inset 2px 2px 0 #FFFFFF',
          }}
          className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 rounded-none border border-black"
        />
      );
    }

    return (
      <div
        key={idx}
        title="No Match"
        className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 rounded-none bg-slate-950 border border-slate-800 opacity-60"
      />
    );
  };

  return (
    <div className="flex items-center justify-center w-full h-full px-1.5 py-1 sm:p-2 overflow-hidden">
      {/* Main 3D Pixelated Block Handheld Console Chassis — Zero CSS rotateX/preserve-3d for 100% reliable Android touch hitboxes */}
      <div
        style={{
          background: theme.bodyGradient,
          borderColor: theme.bodyBorder,
          boxShadow: `
            0 10px 0 ${theme.chassisSideColor},
            0 14px 0 #000000,
            0 24px 40px rgba(0, 0, 0, 0.6),
            inset 0 4px 0 rgba(255, 255, 255, 0.65),
            inset 0 -4px 0 rgba(0, 0, 0, 0.25)
          `,
        }}
        className="relative z-20 w-full max-w-[440px] sm:max-w-[488px] rounded-md border-4 px-2.5 pt-2 pb-2.5 sm:px-4 sm:pt-3 sm:pb-4 flex flex-col justify-between max-h-[calc(100dvh-46px)] sm:max-h-[calc(100dvh-56px)] overflow-hidden"
      >
        {/* Pixelated Square Corner Rivets */}
        <div className="pointer-events-none absolute top-1.5 left-2 h-2 w-2 bg-black/25" />
        <div className="pointer-events-none absolute top-1.5 right-2 h-2 w-2 bg-black/25" />
        <div className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 bg-black/25" />
        <div className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 bg-black/25" />

        {/* TOP HARDWARE HEADER: Menu, Mode Selector, Difficulty & Audio */}
        <div className="relative z-20 flex items-center justify-between gap-1 mb-1.5">
          {/* Left: Start Menu & Mode Selector */}
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => triggerControlPress('HOME_MENU', onOpenTitleMenu)}
              title="Open Start / Load / Difficulty Menu"
              style={{
                background: theme.secondaryButtonGradient,
                boxShadow: '0 3px 0 #000000',
                color: theme.secondaryButtonText,
              }}
              className="h-7 px-1.5 sm:px-2 rounded-none border-2 border-black font-display text-[10px] font-bold flex items-center gap-1 cursor-pointer active:translate-y-0.5 whitespace-nowrap shrink-0"
            >
              <Home className="w-3 h-3" />
              <span className="hidden xs:inline">MENU</span>
            </button>

            <div className="flex items-center bg-black/20 p-0.5 rounded-none border-2 border-black/30">
              <button
                type="button"
                onClick={() =>
                  triggerControlPress('MODE_SOLO', () => onChangeGameMode('SOLO_CAMPAIGN'))
                }
                className={`px-1.5 sm:px-2 py-0.5 rounded-none text-[10px] font-display font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  gameMode === 'SOLO_CAMPAIGN' || gameMode === 'QUICK_PLAY'
                    ? 'bg-slate-900 text-amber-300'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  color:
                    gameMode === 'SOLO_CAMPAIGN' || gameMode === 'QUICK_PLAY'
                      ? '#FCD34D'
                      : theme.labelColor,
                }}
              >
                1P
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerControlPress('MODE_TIMER', () => onChangeGameMode('TIME_ATTACK'))
                }
                className={`px-1.5 sm:px-2 py-0.5 rounded-none text-[10px] font-display font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  gameMode === 'TIME_ATTACK'
                    ? 'bg-amber-400 text-slate-950'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  color: gameMode === 'TIME_ATTACK' ? '#0F172A' : theme.labelColor,
                }}
              >
                TIME
              </button>
              <button
                type="button"
                onClick={() => triggerControlPress('MODE_2P', onOpenMultiplayer)}
                className={`flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 rounded-none text-[10px] font-display font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  gameMode === 'MULTIPLAYER_DUEL'
                    ? 'bg-orange-500 text-white'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{
                  color: gameMode === 'MULTIPLAYER_DUEL' ? '#FFFFFF' : theme.labelColor,
                }}
              >
                <Users className="w-3 h-3" />
                <span>2P</span>
              </button>
            </div>
          </div>

          {/* Right Side: Difficulty Button, LED Mode Rocker & Volume Mute Switch */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={isMultiplayerMode && multiplayerRoom !== null}
              onClick={() => triggerControlPress('DIFF_BTN', cycleDifficulty)}
              title="Click to cycle Difficulty: EASY / MEDIUM / HARD"
              style={{
                background:
                  difficulty === 'EASY'
                    ? '#22C55E'
                    : difficulty === 'MEDIUM'
                    ? '#FACC15'
                    : '#EF4444',
                boxShadow: '0 3px 0 #000000',
                color: difficulty === 'HARD' ? '#FFFFFF' : '#0F172A',
              }}
              className={`h-7 px-1.5 sm:px-2 rounded-none border-2 border-black text-[10px] font-display font-bold transition-all whitespace-nowrap shrink-0 ${
                isMultiplayerMode && multiplayerRoom
                  ? 'opacity-65 cursor-not-allowed'
                  : 'cursor-pointer active:translate-y-0.5'
              }`}
            >
              {isMultiplayerMode && multiplayerRoom
                ? multiplayerRoom.difficulty
                : difficulty}
            </button>

            <button
              type="button"
              disabled={isMultiplayerMode && multiplayerRoom !== null}
              onClick={() => triggerControlPress('HINT_MODE', onToggleHintMode)}
              title={
                hintMode === 'DIRECT'
                  ? 'Direct LEDs: 1-to-1 position match'
                  : 'Mixed LEDs: Summary green & white blocks'
              }
              style={{
                background: theme.secondaryButtonGradient,
                boxShadow: '0 3px 0 #000000',
                color: theme.secondaryButtonText,
              }}
              className={`h-7 px-1.5 sm:px-2 rounded-none border-2 border-black text-[10px] font-display font-bold transition-all whitespace-nowrap shrink-0 ${
                isMultiplayerMode && multiplayerRoom
                  ? 'opacity-60 cursor-not-allowed'
                  : 'cursor-pointer active:translate-y-0.5'
              }`}
            >
              {hintMode === 'DIRECT' ? '1:1' : 'MIX'}
            </button>

            <button
              type="button"
              onClick={() => triggerControlPress('SOUND_TOGGLE', onToggleSound)}
              aria-label={soundEnabled ? 'Mute console audio' : 'Unmute console audio'}
              title={soundEnabled ? 'Sound Effects: ON' : 'Sound Effects: MUTED'}
              style={{
                background: soundEnabled ? '#16A34A' : '#DC2626',
                boxShadow: '0 3px 0 #000000',
                color: '#FFFFFF',
              }}
              className="h-7 px-1.5 sm:px-2 rounded-none border-2 border-black flex items-center gap-1 transition-all cursor-pointer active:translate-y-0.5"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* B. PHYSICAL RECESSED PIXEL MATRIX DISPLAY SCREEN */}
        <div
          style={{
            background: theme.bezelBg,
            borderColor: theme.bezelBorder,
          }}
          className="screen-recess-well led-matrix-pattern relative rounded-none border-4 px-2 py-1.5 sm:px-3.5 sm:py-2.5 flex flex-col justify-between overflow-hidden"
        >
          {/* Top Telemetry Bar + 4 Square Secret-Code Vault Blocks */}
          <div className="flex items-center justify-between gap-1.5 pb-1 mb-1 border-b-2 border-slate-800">
            {/* Left: Digital Level / Room / Timer Readout */}
            <div className="flex items-center gap-1 bg-slate-950 border-2 border-slate-800 px-2 py-0.5 sm:px-2.5 sm:py-1">
              {isMultiplayerMode && multiplayerRoom ? (
                <button
                  type="button"
                  onClick={onOpenMultiplayer}
                  className="flex flex-col text-left cursor-pointer"
                >
                  <span className="text-[8px] sm:text-[9px] font-display text-orange-400 uppercase">
                    ROOM CODE
                  </span>
                  <span className="text-xs sm:text-sm font-mono-tabular font-extrabold text-amber-300 tracking-widest">
                    {multiplayerRoom.code}
                  </span>
                </button>
              ) : gameMode === 'TIME_ATTACK' ? (
                <div className="flex items-center gap-1.5">
                  <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
                  <div className="flex flex-col">
                    <span className="text-[8px] font-display text-slate-400 uppercase">
                      TIMER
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
                    className="p-0.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <div className="flex flex-col items-center min-w-[50px] sm:min-w-[56px]">
                    <span className="text-[8px] font-display text-slate-400 uppercase">
                      LVL / 600
                    </span>
                    <span className="text-xs sm:text-sm font-mono-tabular font-extrabold text-emerald-400 tracking-widest">
                      {String(currentLevel).padStart(3, '0')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeLevel(1)}
                    aria-label="Next Level"
                    className="p-0.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Right: Four Secret-Code Pixel Blocks */}
            <div className="flex items-center gap-1.5 bg-slate-950 border-2 border-slate-800 px-2 py-0.5 sm:px-2.5 sm:py-1">
              <span className="text-[9px] font-display text-slate-400 uppercase mr-0.5 hidden sm:inline">
                SECRET
              </span>
              {[0, 1, 2, 3].map((slotIdx) => {
                const isRevealed =
                  gameStatus === 'VICTORY' ||
                  gameStatus === 'DEFEAT' ||
                  isWaitingForOpponentFairChance;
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
                            background: spec.hex,
                            boxShadow: `0 0 8px ${spec.glowRgba}, inset 2px 2px 0 ${spec.highlightHex}`,
                          }
                        : undefined
                    }
                    className={`h-5 w-5 sm:h-7 sm:w-7 rounded-none flex items-center justify-center font-mono-tabular text-[11px] sm:text-xs font-extrabold ${
                      spec
                        ? 'border-2 border-black'
                        : 'bg-slate-900 border-2 border-slate-800 text-amber-400/80 led-socket-unlit'
                    }`}
                  >
                    {spec ? (
                      <span style={{ color: spec.textContrast }}>{spec.shortKey}</span>
                    ) : (
                      <span>?</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* LIVE 2-DEVICE MULTIPLAYER OPPONENT PROGRESS STRIP */}
          {isMultiplayerMode && (
            <div className="mb-1 px-2 py-0.5 sm:py-1 rounded-none bg-slate-950 border-2 border-orange-500/60 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular">
              {multiplayerRoom ? (
                opponent ? (
                  <>
                    <div className="flex items-center gap-1 min-w-0 truncate">
                      <span className="text-orange-400 font-bold truncate">
                        VS {opponent.name.toUpperCase()}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-200 whitespace-nowrap">
                        ROW {opponent.currentRow}/
                        {multiplayerRoom.targetStepsToBeat || TOTAL_GUESS_ROWS}
                      </span>
                      {multiplayerRoom.targetStepsToBeat !== null && (
                        <span className="text-amber-300 font-bold whitespace-nowrap">
                          (≤{multiplayerRoom.targetStepsToBeat})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-1">
                      {opponent.rowHistory.length > 0 ? (
                        opponent.rowHistory[opponent.rowHistory.length - 1].map((fb, i) => (
                          <span
                            key={i}
                            className={`inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-none border border-black ${
                              fb === 'EXACT'
                                ? 'bg-emerald-400'
                                : fb === 'MISPLACED'
                                ? 'bg-white'
                                : 'bg-slate-800'
                            }`}
                          />
                        ))
                      ) : (
                        <span className="text-slate-400">RACING...</span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-amber-300 truncate">
                      WAITING FOR FRIEND (CODE: {multiplayerRoom.code})
                    </span>
                    <button
                      type="button"
                      onClick={onOpenMultiplayer}
                      className="text-orange-400 underline font-bold ml-2 cursor-pointer shrink-0"
                    >
                      SHARE
                    </button>
                  </div>
                )
              ) : (
                <div className="flex items-center justify-between w-full">
                  <span className="text-slate-300">2P DUEL · HINTS LOCKED</span>
                  <button
                    type="button"
                    onClick={onOpenMultiplayer}
                    className="text-orange-400 underline font-bold cursor-pointer"
                  >
                    CONNECT
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TEN GUESSING ROWS MATRIX (Crisp Square Pixel Blocks) */}
          <div className="flex flex-col gap-0.5 sm:gap-1 my-0.5">
            {guesses.map((row, rowIdx) => {
              const isCurrentRow =
                gameStatus === 'PLAYING' &&
                !isWaitingForOpponentFairChance &&
                rowIdx === activeRowIndex;
              const isPastRow = row.submitted;
              const isLockedByOpponentSteps =
                isMultiplayerMode &&
                multiplayerRoom?.winRule === 'STEP_COUNT_FAIR' &&
                multiplayerRoom.targetStepsToBeat !== null &&
                rowIdx >= multiplayerRoom.targetStepsToBeat;

              return (
                <div
                  key={rowIdx}
                  className={`flex items-center justify-between px-2 py-0.5 sm:px-3 sm:py-1 rounded-none border-2 transition-all duration-150 ${
                    isCurrentRow
                      ? 'bg-slate-900 border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.2)]'
                      : isPastRow
                      ? 'bg-slate-950/80 border-slate-800'
                      : isLockedByOpponentSteps
                      ? 'bg-red-950/20 border-red-900/40 opacity-40'
                      : 'bg-slate-950/45 border-slate-900 opacity-70'
                  }`}
                >
                  {/* Attempt Index Number (01 - 10) */}
                  <div className="w-6 sm:w-7 flex items-center">
                    <span
                      className={`font-mono-tabular text-[11px] sm:text-xs font-extrabold ${
                        isCurrentRow
                          ? 'text-amber-300'
                          : isPastRow
                          ? 'text-slate-400'
                          : 'text-slate-600'
                      }`}
                    >
                      {String(rowIdx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  {/* 4 Secret-Code Guessing Square Pixel Blocks */}
                  <div className="flex items-center gap-2 sm:gap-3.5">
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
                                  background: spec.hex,
                                  boxShadow: `0 2px 0 ${spec.sideColor}, inset 2px 2px 0 ${spec.highlightHex}`,
                                }
                              : undefined
                          }
                          className={`relative h-5.5 w-5.5 sm:h-7 sm:w-7 rounded-none flex items-center justify-center transition-all duration-100 ${
                            spec
                              ? 'border-2 border-black'
                              : 'bg-slate-950 led-socket-unlit border-2 border-slate-800'
                          } ${
                            isActiveSlot
                              ? 'outline-2 outline-amber-300 outline-offset-1 scale-105'
                              : ''
                          } ${
                            isHintHighlighted
                              ? 'outline-2 outline-emerald-400 outline-offset-1'
                              : ''
                          } ${isCurrentRow ? 'cursor-pointer' : ''}`}
                        >
                          {spec && (
                            <span
                              style={{ color: spec.textContrast }}
                              className="font-mono-tabular text-[11px] sm:text-xs font-extrabold leading-none"
                            >
                              {spec.shortKey}
                            </span>
                          )}
                          {!spec && isActiveSlot && (
                            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-none bg-amber-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback Indicator Square Pixel Blocks (4 blocks per row) */}
                  <div
                    className={`flex items-center ${
                      hintMode === 'DIRECT'
                        ? 'gap-1 sm:gap-2 px-1'
                        : 'grid grid-cols-2 gap-1 px-1.5 sm:px-2'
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

          {/* Bottom Screen Status Bar */}
          <div className="mt-1 pt-1 border-t-2 border-slate-800 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular">
            {isWaitingForOpponentFairChance ? (
              <div className="flex items-center justify-between w-full text-amber-300 font-bold">
                <span className="truncate mr-1">
                  SOLVED IN {localMpPlayer?.solveSteps} STEPS! WAITING FOR{' '}
                  {opponent?.name.toUpperCase() || 'PLAYER 2'}...
                </span>
                <button
                  type="button"
                  onClick={onOpenMultiplayer}
                  className="px-2 py-0.5 bg-amber-400 text-slate-950 font-display font-bold cursor-pointer shrink-0"
                >
                  STATUS
                </button>
              </div>
            ) : gameStatus === 'PLAYING' ? (
              <>
                <span className="text-slate-300">
                  ROWS LEFT:{' '}
                  <strong className="text-amber-300">
                    {(multiplayerRoom?.targetStepsToBeat || TOTAL_GUESS_ROWS) -
                      activeRowIndex}
                  </strong>
                </span>
                <span className="text-slate-400">
                  GREEN = EXACT · WHITE = SHIFT
                </span>
              </>
            ) : gameStatus === 'VICTORY' ? (
              <div className="flex items-center justify-between w-full">
                <span className="text-emerald-400 font-bold flex items-center gap-1 truncate mr-1">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  {isMultiplayerMode && multiplayerRoom
                    ? multiplayerRoom.winnerId === localPlayerId
                      ? 'YOU WON THE DUEL!'
                      : 'CODE DECODED!'
                    : `CRACKED IN ${activeRowIndex + 1} STEPS!`}
                </span>
                <button
                  type="button"
                  onClick={onRestartOrNext}
                  className="px-2.5 py-0.5 rounded-none border border-black bg-emerald-400 text-slate-950 font-display font-bold hover:bg-emerald-300 cursor-pointer shrink-0"
                >
                  {gameMode === 'SOLO_CAMPAIGN' ? 'NEXT LVL' : 'NEXT'}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <span className="text-red-400 font-bold flex items-center gap-1 truncate mr-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  {isMultiplayerMode &&
                  multiplayerRoom &&
                  multiplayerRoom.winnerId &&
                  multiplayerRoom.winnerId !== localPlayerId &&
                  multiplayerRoom.winnerId !== 'TIE'
                    ? `${opponent?.name || 'OPPONENT'} WON IN ${
                        opponent?.solveSteps || '?'
                      } STEPS!`
                    : 'DECODE FAILED — CODE REVEALED'}
                </span>
                <button
                  type="button"
                  onClick={onRestartOrNext}
                  className="px-2.5 py-0.5 rounded-none border border-black bg-red-500 text-white font-display font-bold hover:bg-red-400 cursor-pointer shrink-0"
                >
                  RETRY
                </button>
              </div>
            )}
          </div>
        </div>

        {/* C. PHYSICAL 3D PIXELATED SQUARE COLOUR BUTTONS & TACTILE HARDWARE CONTROLS */}
        <div className="mt-1.5 sm:mt-2.5 flex flex-col gap-1.5 sm:gap-2">
          {/* 7 Square Pixel-Block 3D Colour Buttons */}
          <div className="bg-black/15 rounded-none p-1.5 sm:p-2 border-2 border-black/25">
            <div className="grid grid-cols-7 gap-1 sm:gap-2 justify-items-center">
              {CONSOLE_COLORS.map((color) => {
                const isPressed = pressedColorId === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => triggerColorPress(color.id)}
                    aria-label={`Color ${color.name} (Key ${color.shortKey})`}
                    style={{
                      background: color.hex,
                      transform: isPressed ? 'translateY(3px)' : 'translateY(0px)',
                      boxShadow: isPressed
                        ? `0 1px 0 ${color.sideColor}, inset 2px 2px 0 ${color.highlightHex}`
                        : `0 4px 0 ${color.sideColor}, 0 6px 0 #000000, inset 2px 2px 0 ${color.highlightHex}`,
                    }}
                    className="relative h-10 sm:h-12 w-full rounded-none border-2 border-black flex items-center justify-center transition-all duration-75 cursor-pointer select-none"
                  >
                    <span
                      style={{ color: color.textContrast }}
                      className="font-pixel text-xs sm:text-sm font-bold"
                    >
                      {color.shortKey}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Physical Action Deck: Slot Rocker, Clear, Logical Hint, and Submit Enter Trigger */}
          <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-center pt-0.5">
            {/* Slot Left / Right & Clear Square Block Buttons (5 cols) */}
            <div className="col-span-5 grid grid-cols-3 gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => triggerControlPress('LEFT', () => onMoveSlot(-1))}
                aria-label="Previous Slot"
                title="Move Left (Left Arrow)"
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'LEFT' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'LEFT'
                      ? '0 1px 0 #000000'
                      : '0 4px 0 #000000',
                }}
                className="h-10 sm:h-11 rounded-none border-2 border-black flex items-center justify-center transition-all duration-75 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={() => triggerControlPress('RIGHT', () => onMoveSlot(1))}
                aria-label="Next Slot"
                title="Move Right (Right Arrow)"
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'RIGHT' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'RIGHT'
                      ? '0 1px 0 #000000'
                      : '0 4px 0 #000000',
                }}
                className="h-10 sm:h-11 rounded-none border-2 border-black flex items-center justify-center transition-all duration-75 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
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
                      ? '0 1px 0 #000000'
                      : '0 4px 0 #000000',
                }}
                className="h-10 sm:h-11 rounded-none border-2 border-black flex items-center justify-center transition-all duration-75 cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>

            {/* Logical Solver / Hint Hardware Button (3 cols) — DISABLED IN 2P MODE */}
            <div className="col-span-3">
              <button
                type="button"
                disabled={isMultiplayerMode}
                onClick={() => {
                  if (isMultiplayerMode) return;
                  triggerControlPress('HINT', onOpenSolver);
                }}
                title={
                  isMultiplayerMode
                    ? 'Hints are locked for both players during 2P Mode'
                    : 'Open Logical Solver & Step-by-Step Hint (Key: H)'
                }
                style={{
                  background: theme.secondaryButtonGradient,
                  color: theme.secondaryButtonText,
                  transform:
                    pressedControl === 'HINT' ? 'translateY(2px)' : 'translateY(0px)',
                  boxShadow:
                    pressedControl === 'HINT'
                      ? '0 1px 0 #000000'
                      : '0 4px 0 #000000',
                }}
                className={`w-full h-10 sm:h-11 rounded-none border-2 border-black flex items-center justify-center gap-1 font-display text-[11px] sm:text-xs font-bold tracking-tight transition-all duration-75 whitespace-nowrap shrink-0 ${
                  isMultiplayerMode
                    ? 'opacity-45 cursor-not-allowed'
                    : 'cursor-pointer'
                }`}
              >
                {isMultiplayerMode ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>LOCK</span>
                  </>
                ) : (
                  <>
                    <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                    <span>HINT</span>
                  </>
                )}
              </button>
            </div>

            {/* Primary Raised Square Block Submit / Next Trigger Button (4 cols) */}
            <div className="col-span-4">
              {gameStatus === 'PLAYING' && !isWaitingForOpponentFairChance ? (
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
                        ? 'translateY(2px)'
                        : 'translateY(0px)',
                    boxShadow:
                      pressedControl === 'SUBMIT'
                        ? '0 1px 0 #000000'
                        : '0 4px 0 #000000',
                  }}
                  className={`w-full h-10 sm:h-11 rounded-none border-2 border-black flex items-center justify-center gap-1 font-display text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-75 whitespace-nowrap shrink-0 ${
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
                    boxShadow: '0 4px 0 #000000',
                  }}
                  className="w-full h-10 sm:h-11 rounded-none border-2 border-black flex items-center justify-center gap-1 font-display text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-75 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
                  <span>
                    {isWaitingForOpponentFairChance
                      ? 'DUEL'
                      : gameStatus === 'VICTORY' && gameMode === 'SOLO_CAMPAIGN'
                      ? 'NEXT'
                      : 'RESET'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
