import React, { useState } from 'react';
import {
  CONSOLE_COLORS,
  DifficultyLevel,
  DuelWinRule,
  HintMode,
  MultiplayerRoomState,
  TOTAL_GUESS_ROWS,
} from '../types/game';
import { CreateRoomSettings } from '../utils/peerMultiplayer';
import {
  Users,
  Copy,
  Check,
  X,
  Trophy,
  RotateCcw,
  Share2,
  ArrowRight,
  LogOut,
  Loader2,
  Scale,
  Zap,
} from 'lucide-react';

interface MultiplayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: MultiplayerRoomState | null;
  localPlayerId: string;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  connectionStatus: 'IDLE' | 'CONNECTING' | 'CONNECTED';
  errorMsg: string | null;
  defaultDifficulty: DifficultyLevel;
  onCreateRoom: (settings: CreateRoomSettings) => void;
  onJoinRoom: (code: string) => void;
  onStartNextRound: () => void;
  onLeaveRoom: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  onClose,
  room,
  localPlayerId,
  playerName,
  onChangePlayerName,
  connectionStatus,
  errorMsg,
  defaultDifficulty,
  onCreateRoom,
  onJoinRoom,
  onStartNextRound,
  onLeaveRoom,
}) => {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [allowDuplicates, setAllowDuplicates] = useState<boolean>(
    defaultDifficulty === 'HARD'
  );
  const [hintMode, setHintMode] = useState<HintMode>(
    defaultDifficulty === 'EASY' ? 'DIRECT' : 'INDIRECT'
  );
  const [winRule, setWinRule] = useState<DuelWinRule>('STEP_COUNT_FAIR');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const handleSelectDifficultyPreset = (diff: DifficultyLevel) => {
    setDifficulty(diff);
    if (diff === 'EASY') {
      setHintMode('DIRECT');
      setAllowDuplicates(false);
    } else if (diff === 'MEDIUM') {
      setHintMode('INDIRECT');
      setAllowDuplicates(false);
    } else {
      setHintMode('INDIRECT');
      setAllowDuplicates(true);
    }
  };

  const shareUrl = room
    ? `${window.location.origin}${window.location.pathname}?room=${room.code}`
    : window.location.href;

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard.writeText(room.code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCodeInput.trim().length < 4 || connectionStatus === 'CONNECTING') return;
    onJoinRoom(joinCodeInput.trim().toUpperCase());
  };

  const localPlayer = room?.players.find((p) => p.id === localPlayerId);
  const opponent = room?.players.find((p) => p.id !== localPlayerId);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-none bg-slate-900 border-4 border-slate-700 text-slate-100 p-4 sm:p-6 shadow-[0_12px_0_#000000] max-h-[92dvh] overflow-y-auto">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-none bg-orange-500 border-2 border-black flex items-center justify-center text-white shadow-[0_3px_0_#000000]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-300 uppercase">
                2-DEVICE P2P CODE DUEL
              </h2>
              <p className="text-xs text-slate-400 font-mono-tabular">
                Connect 2 Phones or Laptops · Hints Locked
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 px-3.5 py-2.5 rounded-none bg-red-500/20 border-2 border-red-500 text-red-200 text-xs font-mono-tabular">
            {errorMsg}
          </div>
        )}

        {!room ? (
          /* STATE 1: CREATE OR JOIN A ROOM WITH FULL CUSTOM SETTINGS */
          <div className="flex flex-col gap-4">
            {/* Player Nickname Input */}
            <div>
              <label className="block text-xs font-display font-bold text-slate-300 mb-1.5 uppercase">
                YOUR PLAYER NAME
              </label>
              <input
                type="text"
                maxLength={16}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full h-11 px-3.5 rounded-none bg-slate-950 border-2 border-slate-700 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Option A: Create Room & Configure Duel Settings */}
            <div className="p-4 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-display text-xs sm:text-sm font-bold text-amber-300 uppercase">
                  1. CREATE NEW 2P GAME & SETTINGS
                </span>
                <span className="text-[11px] text-orange-400 font-mono-tabular">
                  10 ROWS · NO HINTS
                </span>
              </div>

              {/* Difficulty Preset Bar: Easy / Medium / Hard */}
              <div>
                <span className="block text-[11px] font-display text-slate-400 mb-1.5 uppercase">
                  DIFFICULTY PRESET
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => handleSelectDifficultyPreset(diff)}
                      className={`h-9 rounded-none border-2 font-display text-xs font-bold transition-colors cursor-pointer ${
                        difficulty === diff
                          ? 'bg-amber-400 text-slate-950 border-black'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Toggles: Duplicate Colors & Feedback LED Mode */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-display text-slate-400 uppercase">
                    COLOR DUPLICATES
                  </span>
                  <button
                    type="button"
                    onClick={() => setAllowDuplicates((prev) => !prev)}
                    className={`h-10 px-2.5 rounded-none border-2 font-mono-tabular text-xs font-bold cursor-pointer transition-colors ${
                      allowDuplicates
                        ? 'bg-orange-500 text-white border-black'
                        : 'bg-slate-900 text-emerald-400 border-slate-800'
                    }`}
                  >
                    {allowDuplicates ? 'DUPLICATES: ON' : '4 DISTINCT COLORS'}
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-display text-slate-400 uppercase">
                    FEEDBACK LED MODE
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHintMode((prev) => (prev === 'DIRECT' ? 'INDIRECT' : 'DIRECT'))
                    }
                    className={`h-10 px-2.5 rounded-none border-2 font-mono-tabular text-xs font-bold cursor-pointer transition-colors ${
                      hintMode === 'DIRECT'
                        ? 'bg-sky-400 text-slate-950 border-black'
                        : 'bg-slate-900 text-amber-300 border-slate-800'
                    }`}
                  >
                    {hintMode === 'DIRECT' ? '1-TO-1 DIRECT' : 'MIXED SUMMARY'}
                  </button>
                </div>
              </div>

              {/* Win Rule Selection: Fair Step-Count Chance vs First-to-Finish Race */}
              <div>
                <span className="block text-[10px] font-display text-slate-400 mb-1.5 uppercase">
                  ROUND WIN RULE (WHEN PLAYER A SOLVES IN N STEPS)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWinRule('STEP_COUNT_FAIR')}
                    className={`p-2.5 rounded-none border-2 text-left transition-colors cursor-pointer ${
                      winRule === 'STEP_COUNT_FAIR'
                        ? 'bg-emerald-500/20 border-emerald-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-display text-xs font-bold text-emerald-300 mb-0.5">
                      <Scale className="w-3.5 h-3.5 shrink-0" />
                      <span>FAIR STEP CHANCE</span>
                    </div>
                    <p className="text-[10px] font-mono-tabular leading-snug text-slate-300">
                      If Player A solves in 5 steps, Player B gets up to 5 steps to beat or tie!
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWinRule('FIRST_TO_FINISH')}
                    className={`p-2.5 rounded-none border-2 text-left transition-colors cursor-pointer ${
                      winRule === 'FIRST_TO_FINISH'
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-display text-xs font-bold text-amber-300 mb-0.5">
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span>INSTANT SPEED RACE</span>
                    </div>
                    <p className="text-[10px] font-mono-tabular leading-snug text-slate-300">
                      First player to crack the code wins the round immediately!
                    </p>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={connectionStatus === 'CONNECTING'}
                onClick={() =>
                  onCreateRoom({
                    difficulty,
                    hintMode,
                    allowDuplicates,
                    winRule,
                  })
                }
                style={{ boxShadow: '0 4px 0 #7C2D12' }}
                className="w-full h-12 rounded-none border-2 border-black bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:translate-y-0.5"
              >
                {connectionStatus === 'CONNECTING' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>GENERATING ROOM CODE...</span>
                  </>
                ) : (
                  <>
                    <span>CREATE ROOM & GET CODE</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Option B: Enter Friend's Code */}
            <form
              onSubmit={handleJoinSubmit}
              className="p-4 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-xs sm:text-sm font-bold text-white uppercase">
                  2. HAVE A CODE? JOIN FRIEND
                </span>
                <span className="text-[11px] text-slate-400 font-mono-tabular">
                  ENTER 4-CHAR CODE
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="7X4K"
                  className="flex-1 h-12 px-4 rounded-none bg-slate-900 border-2 border-slate-700 font-mono-tabular text-xl font-extrabold tracking-[0.25em] text-amber-300 uppercase text-center focus:outline-none focus:border-orange-400"
                />
                <button
                  type="submit"
                  disabled={
                    joinCodeInput.trim().length < 4 || connectionStatus === 'CONNECTING'
                  }
                  style={{ boxShadow: '0 4px 0 #14532D' }}
                  className="h-12 px-5 rounded-none border-2 border-black bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-display font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  {connectionStatus === 'CONNECTING' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : null}
                  <span>JOIN DUEL</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* STATE 2: ACTIVE ROOM LOBBY OR ROUND SUMMARY */
          <div className="flex flex-col gap-4">
            {/* Big 4-Character Room Code Display Card */}
            <div className="p-4 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col items-center text-center">
              <span className="text-xs font-mono-tabular text-slate-400 uppercase tracking-wider">
                ROOM CODE · ROUND {room.roundNumber} · {room.difficulty}
              </span>
              <div className="my-2 font-pixel text-3xl sm:text-4xl font-bold tracking-[0.2em] text-amber-300">
                {room.code}
              </div>

              {/* Active Room Rule Tags */}
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono-tabular text-emerald-400 mb-3">
                <span>{room.allowDuplicates ? 'DUPLICATES: ON' : '4 DISTINCT COLORS'}</span>
                <span>·</span>
                <span>{room.hintMode === 'DIRECT' ? '1:1 DIRECT LEDS' : 'MIXED LEDS'}</span>
                <span>·</span>
                <span>
                  {room.winRule === 'STEP_COUNT_FAIR'
                    ? 'FAIR STEP CHANCE'
                    : 'INSTANT SPEED RACE'}
                </span>
              </div>

              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex-1 h-10 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>COPIED</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>COPY CODE</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 h-10 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>LINK COPIED</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>INVITE LINK</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Fair Step-Count Alert Banner if one player has already solved */}
            {room.status === 'RACING' &&
              room.winRule === 'STEP_COUNT_FAIR' &&
              room.targetStepsToBeat !== null && (
                <div className="p-3 rounded-none bg-amber-500/20 border-2 border-amber-400 text-amber-200 text-xs font-mono-tabular">
                  {room.firstSolverId === localPlayerId
                    ? `You cracked the code in ${room.targetStepsToBeat} steps! Waiting to see if ${
                        opponent?.name || 'Player 2'
                      } can find it within ${room.targetStepsToBeat} steps...`
                    : `${
                        opponent?.name || 'Opponent'
                      } cracked the code in ${room.targetStepsToBeat} steps! You have until Row ${
                        room.targetStepsToBeat
                      } to find it!`}
                </div>
              )}

            {/* Head-to-Head Players Card */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Local Player */}
              <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-display font-bold text-sky-400 truncate">
                    {localPlayer?.name || playerName} (YOU)
                  </span>
                  {room.winnerId === localPlayerId && (
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                </div>
                <div className="text-xs font-mono-tabular text-slate-300">
                  Row: <strong>{localPlayer?.currentRow || 0}/{TOTAL_GUESS_ROWS}</strong>
                </div>
                {localPlayer?.solved && (
                  <div className="text-[11px] font-mono-tabular text-emerald-400 mt-1">
                    Cracked in {localPlayer.solveSteps} steps (
                    {((localPlayer.solveTimeMs || 0) / 1000).toFixed(1)}s)
                  </div>
                )}
              </div>

              {/* Opponent Player */}
              <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col justify-between">
                {opponent ? (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-display font-bold text-orange-400 truncate">
                        {opponent.name}
                      </span>
                      {room.winnerId === opponent.id && (
                        <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs font-mono-tabular text-slate-300">
                      Row: <strong>{opponent.currentRow}/{TOTAL_GUESS_ROWS}</strong>
                    </div>
                    {opponent.solved && (
                      <div className="text-[11px] font-mono-tabular text-emerald-400 mt-1">
                        Cracked in {opponent.solveSteps} steps (
                        {((opponent.solveTimeMs || 0) / 1000).toFixed(1)}s)
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col justify-center h-full text-xs font-mono-tabular text-slate-400">
                    <span>Waiting for Player 2 to enter code...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Revealed Secret Code when Round Finished */}
            {room.status === 'FINISHED' && room.secretCode && (
              <div className="p-3.5 rounded-none bg-slate-950 border-2 border-emerald-500 flex items-center justify-between">
                <div>
                  <div className="text-xs font-display font-bold text-white uppercase">
                    {room.winnerId === localPlayerId
                      ? 'VICTORY! YOU WON THE ROUND!'
                      : room.winnerId === 'TIE'
                      ? 'ROUND DRAW!'
                      : `${opponent?.name || 'OPPONENT'} WON THE ROUND!`}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-400">
                    Secret 4-Block Code Revealed
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {room.secretCode.map((c, idx) => {
                    const spec = CONSOLE_COLORS[c];
                    return (
                      <div
                        key={idx}
                        style={{
                          background: spec.hex,
                          boxShadow: `0 2px 0 ${spec.sideColor}`,
                        }}
                        className="w-7 h-7 rounded-none border-2 border-black flex items-center justify-center font-mono-tabular text-xs font-bold"
                      >
                        <span style={{ color: spec.textContrast }}>{spec.shortKey}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              {room.status === 'RACING' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-11 rounded-none border-2 border-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs sm:text-sm cursor-pointer"
                >
                  RETURN TO CONSOLE
                </button>
              )}

              {room.status === 'FINISHED' && (
                <button
                  type="button"
                  onClick={() => {
                    onStartNextRound();
                    onClose();
                  }}
                  className="flex-1 h-11 rounded-none border-2 border-black bg-orange-500 hover:bg-orange-400 text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>NEXT ROUND</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="h-11 px-4 rounded-none border-2 border-black bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>LEAVE</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
