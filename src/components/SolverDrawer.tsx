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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 text-slate-100 p-5 sm:p-6 shadow-2xl max-h-[88dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Logical Decoder Assistant
              </h2>
              <p className="text-xs text-slate-400">
                Information-theoretic deduction · {hintMode === 'DIRECT' ? '1-to-1 Direct Mode' : 'Indirect Mode'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close solver"
            className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Remaining Candidate Count & Primary Deduction Tip */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono-tabular text-slate-400 uppercase">
              VALID COMBINATIONS LEFT
            </span>
            <span className="font-mono-tabular text-lg font-extrabold text-amber-400">
              {insight.totalCandidatesRemaining}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {insight.headlineTip}
          </p>
        </div>

        {/* Confirmed & Eliminated Colors Breakdown */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 mb-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirmed In Code</span>
            </div>
            {insight.confirmedPresentColors.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {insight.confirmedPresentColors.map((c) => {
                  const spec = CONSOLE_COLORS[c];
                  return (
                    <div
                      key={c}
                      style={{ background: spec.topGradient }}
                      title={spec.name}
                      className="w-6 h-6 rounded-full border border-white/40"
                    />
                  );
                })}
              </div>
            ) : (
              <span className="text-xs text-slate-400">Not isolated yet</span>
            )}
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-red-400 mb-2">
              <Ban className="w-3.5 h-3.5" />
              <span>Ruled Out Colors</span>
            </div>
            {insight.eliminatedColors.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {insight.eliminatedColors.map((c) => {
                  const spec = CONSOLE_COLORS[c];
                  return (
                    <div
                      key={c}
                      style={{ background: spec.topGradient }}
                      title={spec.name}
                      className="w-6 h-6 rounded-full border border-white/30 opacity-60"
                    />
                  );
                })}
              </div>
            ) : (
              <span className="text-xs text-slate-400">None eliminated yet</span>
            )}
          </div>
        </div>

        {/* Recommended Next Optimal Probe */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-white mb-1">
              Optimal Next Guess Probe
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              {insight.suggestedGuess.map((c, idx) => {
                const spec = CONSOLE_COLORS[c];
                return (
                  <div
                    key={idx}
                    style={{ background: spec.topGradient }}
                    className="w-7 h-7 rounded-full border border-white/40 flex items-center justify-center text-[11px] font-mono-tabular font-bold"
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
            className="h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Fill Row</span>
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
          className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Reveal 1 Verified Slot in Active Row</span>
        </button>
      </div>
    </div>
  );
};
