import React, { useState } from 'react';
import {
  CONSOLE_COLORS,
  DifficultyLevel,
  SavedGameSnapshot,
  SHELL_THEMES,
  ShellThemeId,
} from '../types/game';
import { Play, FolderOpen, Users, Timer, Volume2, VolumeX } from 'lucide-react';

interface StartMenuScreenProps {
  shellTheme: ShellThemeId;
  onChangeShellTheme: (theme: ShellThemeId) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  savedGame: SavedGameSnapshot | null;
  onStartNewGame: (
    difficulty: DifficultyLevel,
    mode: 'SOLO_CAMPAIGN' | 'TIME_ATTACK'
  ) => void;
  onLoadSavedGame: () => void;
  onOpenMultiplayerDuel: (difficulty: DifficultyLevel) => void;
}

export const StartMenuScreen: React.FC<StartMenuScreenProps> = ({
  shellTheme,
  onChangeShellTheme,
  soundEnabled,
  onToggleSound,
  savedGame,
  onStartNewGame,
  onLoadSavedGame,
  onOpenMultiplayerDuel,
}) => {
  const [step, setStep] = useState<'PRESS_START' | 'MAIN_MENU'>('PRESS_START');
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyLevel>('MEDIUM');

  const theme = SHELL_THEMES[shellTheme];

  const difficultyDetails: Record<
    DifficultyLevel,
    { label: string; desc: string; badge: string }
  > = {
    EASY: {
      label: 'EASY',
      desc: '1-to-1 Direct Slot LEDs · No Duplicate Colors',
      badge: 'DIRECT LEDS',
    },
    MEDIUM: {
      label: 'MEDIUM',
      desc: 'Mixed Summary LEDs · 4 Distinct Colors',
      badge: 'STANDARD',
    },
    HARD: {
      label: 'HARD',
      desc: 'Mixed Summary LEDs · Duplicate Colors Allowed',
      badge: 'DUPLICATES ON',
    },
  };

  return (
    <div className="relative z-20 flex items-center justify-center w-full h-full p-3 sm:p-6">
      {/* Pixelated Arcade Handheld Cartridge Unit */}
      <div
        style={{
          background: theme.bodyGradient,
          borderColor: theme.bodyBorder,
          boxShadow: `
            0 12px 0 ${theme.chassisSideColor},
            0 22px 45px rgba(0, 0, 0, 0.65),
            inset 0 4px 0 rgba(255, 255, 255, 0.65),
            inset 0 -4px 0 rgba(0, 0, 0, 0.25)
          `,
        }}
        className="w-full max-w-[460px] rounded-md border-4 p-4 sm:p-6 flex flex-col justify-between"
      >
        {/* Top Console Header */}
        <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-black/15">
          <div className="flex items-center gap-2">
            <span
              style={{ color: theme.labelColor }}
              className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase"
            >
              SUPER DECODER 8-BIT
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Shell Theme Quick Cycle */}
            {(['CLASSIC_WHITE', 'MATTE_BLACK', 'RETRO_TEAL'] as ShellThemeId[]).map(
              (tId) => (
                <button
                  key={tId}
                  type="button"
                  onClick={() => onChangeShellTheme(tId)}
                  className={`px-2 py-1 rounded-none border-2 text-[10px] font-display font-bold cursor-pointer transition-transform active:translate-y-0.5 ${
                    shellTheme === tId
                      ? 'bg-slate-900 text-amber-300 border-black'
                      : 'bg-black/15 text-current border-transparent opacity-75'
                  }`}
                  style={{
                    color: shellTheme === tId ? '#FCD34D' : theme.labelColor,
                  }}
                >
                  {tId === 'CLASSIC_WHITE'
                    ? 'GREY'
                    : tId === 'MATTE_BLACK'
                    ? 'BLK'
                    : 'TEAL'}
                </button>
              )
            )}

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Sound ON' : 'Sound MUTED'}
              style={{
                background: soundEnabled ? '#16A34A' : '#DC2626',
                boxShadow: '0 3px 0 #000000',
              }}
              className="p-1.5 rounded-none border-2 border-black text-white cursor-pointer active:translate-y-0.5"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Recessed Retro Pixel Matrix Screen */}
        <div
          style={{
            background: theme.bezelBg,
            borderColor: theme.bezelBorder,
          }}
          className="screen-recess-well led-matrix-pattern rounded-none border-4 p-4 sm:p-5 flex flex-col items-center text-center"
        >
          {/* Decorative 7 Pixel Color Blocks Header */}
          <div className="flex items-center justify-center gap-2 mb-4">
            {CONSOLE_COLORS.map((c) => (
              <div
                key={c.id}
                style={{
                  background: c.hex,
                  boxShadow: `0 3px 0 ${c.sideColor}`,
                }}
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-none border-2 border-black flex items-center justify-center font-mono-tabular text-xs font-extrabold"
              >
                <span style={{ color: c.textContrast }}>{c.shortKey}</span>
              </div>
            ))}
          </div>

          <h1 className="font-pixel text-lg sm:text-xl text-amber-300 tracking-wider leading-snug mb-1.5 drop-shadow-[0_3px_0_rgba(0,0,0,0.9)]">
            SUPER DECODER
          </h1>
          <p className="font-display text-[11px] sm:text-xs text-emerald-400 tracking-widest uppercase mb-5">
            RETRO PIXEL CODE-BREAKER CONSOLE
          </p>

          {step === 'PRESS_START' ? (
            /* STEP 1: ARCADE START SCREEN */
            <div className="w-full flex flex-col items-center gap-4 my-2">
              <div className="p-3.5 w-full bg-slate-950/90 border-2 border-slate-800 text-left text-xs text-slate-300 font-mono-tabular space-y-1.5">
                <div>• CRACK THE 4-BLOCK COLOR CODE IN 10 ROWS</div>
                <div>• GREEN BLOCK = EXACT POSITION MATCH</div>
                <div>• WHITE BLOCK = RIGHT COLOR, WRONG SPOT</div>
                <div>• 1P CAMPAIGN + 2-DEVICE ROOM CODE DUELS</div>
              </div>

              <button
                type="button"
                onClick={() => setStep('MAIN_MENU')}
                style={{
                  background: theme.accentButtonGradient,
                  color: theme.accentText,
                  boxShadow: `0 5px 0 ${theme.accentButtonSide}, 0 8px 16px rgba(0,0,0,0.45)`,
                }}
                className="w-full h-14 rounded-none border-2 border-black font-pixel text-sm sm:text-base tracking-wider flex items-center justify-center gap-3 cursor-pointer active:translate-y-1 transition-all"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>START</span>
              </button>
            </div>
          ) : (
            /* STEP 2: NEW GAME / LOAD GAME & DIFFICULTY (EASY, MEDIUM, HARD) */
            <div className="w-full flex flex-col gap-3.5 text-left">
              {/* Difficulty Selector: EASY / MEDIUM / HARD */}
              <div className="bg-slate-950/90 border-2 border-slate-800 p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display text-xs font-bold text-amber-300 uppercase">
                    SELECT DIFFICULTY MODE
                  </span>
                  <span className="text-[10px] font-mono-tabular text-emerald-400 font-bold">
                    {difficultyDetails[selectedDifficulty].badge}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-2">
                  {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((diff) => {
                    const active = selectedDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setSelectedDifficulty(diff)}
                        style={{
                          boxShadow: active ? '0 3px 0 #000000' : 'none',
                        }}
                        className={`h-10 rounded-none border-2 font-display text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-black -translate-y-0.5'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {diff}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] font-mono-tabular text-slate-300">
                  {difficultyDetails[selectedDifficulty].desc}
                </p>
              </div>

              {/* Action Buttons: NEW GAME, LOAD GAME, TIME ATTACK, 2P DUEL */}
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onStartNewGame(selectedDifficulty, 'SOLO_CAMPAIGN')}
                  style={{
                    background: 'linear-gradient(180deg, #22C55E 0%, #16A34A 100%)',
                    boxShadow: '0 4px 0 #14532D',
                  }}
                  className="w-full h-12 rounded-none border-2 border-black text-slate-950 font-display text-sm font-extrabold tracking-wide flex items-center justify-center gap-2 cursor-pointer active:translate-y-1 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>NEW GAME ({selectedDifficulty})</span>
                </button>

                <button
                  type="button"
                  disabled={!savedGame}
                  onClick={onLoadSavedGame}
                  style={{
                    boxShadow: savedGame ? '0 4px 0 #0F172A' : 'none',
                  }}
                  className={`w-full h-12 rounded-none border-2 font-display text-xs sm:text-sm font-bold tracking-wide flex items-center justify-center gap-2 transition-all ${
                    savedGame
                      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 border-black cursor-pointer active:translate-y-1'
                      : 'bg-slate-900/60 text-slate-600 border-slate-800 cursor-not-allowed'
                  }`}
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>
                    {savedGame
                      ? `LOAD GAME (LVL ${String(savedGame.currentLevel).padStart(
                          3,
                          '0'
                        )} · ${savedGame.difficulty} · ROW ${
                          savedGame.activeRowIndex + 1
                        }/10)`
                      : 'LOAD GAME (NO SAVED SESSION)'}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartNewGame(selectedDifficulty, 'TIME_ATTACK')}
                    style={{
                      boxShadow: '0 4px 0 #78350F',
                    }}
                    className="h-11 rounded-none border-2 border-black bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5"
                  >
                    <Timer className="w-4 h-4" />
                    <span>TIME ATTACK</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenMultiplayerDuel(selectedDifficulty)}
                    style={{
                      boxShadow: '0 4px 0 #7C2D12',
                    }}
                    className="h-11 rounded-none border-2 border-black bg-orange-500 hover:bg-orange-400 text-white font-display text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5"
                  >
                    <Users className="w-4 h-4" />
                    <span>2P CODE DUEL</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
