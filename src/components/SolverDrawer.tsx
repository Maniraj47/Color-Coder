import React from 'react';
import {
  ColorId,
  CONSOLE_COLORS,
  DeductionInsight,
  HintMode,
} from '../types/game';
import { Lightbulb, X, Sparkles, CheckCircle2, Ban, ArrowRight } from 'lucide-react';

interface SolverDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  insight: DeductionInsight;
  hintMode: HintMode;
  onApplySuggestedGuess: (guess: ColorId[]) => void;
  onRevealSingleSecretSlot: () => void;
}

export const SolverDrawer: React.FC<SolverDrawerProps> = ({
  isOpen,
  onClose,
  insight,
  hintMode,
  onApplySuggestedGuess,
  onRevealSingleSecretSlot,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-0 sm:p-4">
      <div className="w-full max-w-md rounded-none bg-slate-900 border-4 border-slate-700 text-slate-100 p-5 sm:p-6 shadow-[0_12px_0_#000000] max-h-[88dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-none bg-amber-400 border-2 border-black flex items-center justify-center text-slate-950">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-300 uppercase">
                8-BIT LOGICAL SOLVER
              </h2>
              <p className="text-xs font-mono-tabular text-slate-400">
                {hintMode === 'DIRECT' ? '1-to-1 Direct LEDs' : 'Mixed Summary LEDs'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close solver"
            className="h-9 w-9 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Remaining Candidate Count & Primary Deduction Tip */}
        <div className="p-4 rounded-none bg-slate-950 border-2 border-slate-800 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-display text-slate-400 uppercase">
              POSSIBLE CODES LEFT
            </span>
            <span className="font-pixel text-base font-bold text-amber-300">
              {insight.totalCandidatesRemaining}
            </span>
          </div>
          <p className="text-xs font-mono-tabular text-slate-200 leading-relaxed">
            {insight.headlineTip}
          </p>
        </div>

        {/* Confirmed & Eliminated Colors Breakdown */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-emerald-400 mb-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>CONFIRMED</span>
            </div>
            {insight.confirmedPresentColors.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {insight.confirmedPresentColors.map((c) => {
                  const spec = CONSOLE_COLORS[c];
                  return (
                    <div
                      key={c}
                      style={{ background: spec.hex }}
                      title={spec.name}
                      className="w-6 h-6 rounded-none border-2 border-black flex items-center justify-center font-mono-tabular text-xs font-bold"
                    >
                      <span style={{ color: spec.textContrast }}>{spec.shortKey}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <span className="text-xs font-mono-tabular text-slate-400">None isolated</span>
            )}
          </div>

          <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-red-400 mb-2">
              <Ban className="w-3.5 h-3.5" />
              <span>RULED OUT</span>
            </div>
            {insight.eliminatedColors.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {insight.eliminatedColors.map((c) => {
                  const spec = CONSOLE_COLORS[c];
                  return (
                    <div
                      key={c}
                      style={{ background: spec.hex }}
                      title={spec.name}
                      className="w-6 h-6 rounded-none border-2 border-black opacity-50 flex items-center justify-center font-mono-tabular text-xs font-bold"
                    >
                      <span style={{ color: spec.textContrast }}>{spec.shortKey}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <span className="text-xs font-mono-tabular text-slate-400">None ruled out</span>
            )}
          </div>
        </div>

        {/* Recommended Next Optimal Probe */}
        <div className="p-4 rounded-none bg-slate-950 border-2 border-slate-800 mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-display font-bold text-white mb-1 uppercase">
              RECOMMENDED NEXT GUESS
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              {insight.suggestedGuess.map((c, idx) => {
                const spec = CONSOLE_COLORS[c];
                return (
                  <div
                    key={idx}
                    style={{
                      background: spec.hex,
                      boxShadow: `0 2px 0 ${spec.sideColor}`,
                    }}
                    className="w-7 h-7 rounded-none border-2 border-black flex items-center justify-center text-xs font-mono-tabular font-bold"
                  >
                    <span style={{ color: spec.textContrast }}>{spec.shortKey}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onApplySuggestedGuess(insight.suggestedGuess);
              onClose();
            }}
            className="h-10 px-3.5 rounded-none border-2 border-black bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>FILL ROW</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Single Peg Hardware Hint Reveal */}
        <button
          type="button"
          onClick={() => {
            onRevealSingleSecretSlot();
            onClose();
          }}
          style={{ boxShadow: '0 4px 0 #78350F' }}
          className="w-full h-11 rounded-none border-2 border-black bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>REVEAL 1 VERIFIED BLOCK IN ROW</span>
        </button>
      </div>
    </div>
  );
};
