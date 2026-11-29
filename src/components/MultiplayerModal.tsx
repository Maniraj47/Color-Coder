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
  RefreshCw,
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
  onReconnectRoom: () => void;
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
  onReconnectRoom,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2.5 sm:p-4 overflow-hidden">
      <div className="w-full max-w-[440px] rounded-none bg-slate-900 border-4 border-slate-700 text-slate-100 p-3.5 sm:p-5 shadow-[0_8px_0_#000000] max-h-[92dvh] overflow-y-auto overflow-x-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b-2 border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-none bg-orange-500 border-2 border-black flex items-center justify-center text-white shadow-[0_2px_0_#000000]">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xs sm:text-sm font-bold text-amber-300 uppercase truncate">
                2-DEVICE P2P CODE DUEL
              </h2>
              <p className="text-[11px] text-slate-400 font-mono-tabular truncate">
                Auto-Reconnects After WhatsApp Switch
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 shrink-0 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 px-3 py-2 rounded-none bg-red-500/20 border-2 border-red-500 text-red-200 text-xs font-mono-tabular break-words">
            {errorMsg}
          </div>
        )}

        {!room ? (
          /* STATE 1: CREATE OR JOIN A ROOM WITH FULL CUSTOM SETTINGS */
          <div className="flex flex-col gap-3">
            {/* Player Nickname Input */}
            <div>
              <label className="block text-[11px] font-display font-bold text-slate-300 mb-1 uppercase">
                YOUR PLAYER NAME
              </label>
              <input
                type="text"
                maxLength={16}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full h-10 px-3 rounded-none bg-slate-950 border-2 border-slate-700 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Option A: Create Room & Configure Duel Settings */}
            <div className="p-3 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-1 border-b border-slate-800 pb-1.5">
                <span className="font-display text-xs font-bold text-amber-300 uppercase">
                  1. CREATE NEW 2P ROOM
                </span>
                <span className="text-[10px] text-orange-400 font-mono-tabular shrink-0">
                  10 ROWS · NO HINTS
                </span>
              </div>

              {/* Difficulty Preset Bar: Easy / Medium / Hard */}
              <div>
                <span className="block text-[10px] font-display text-slate-400 mb-1 uppercase">
                  DIFFICULTY PRESET
                </span>
                <div className="grid grid-cols-3 gap-1.5">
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
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[10px] font-display text-slate-400 uppercase truncate">
                    COLOR DUPLICATES
                  </span>
                  <button
                    type="button"
                    onClick={() => setAllowDuplicates((prev) => !prev)}
                    className={`h-9 px-2 rounded-none border-2 font-mono-tabular text-[11px] font-bold cursor-pointer transition-colors truncate ${
                      allowDuplicates
                        ? 'bg-orange-500 text-white border-black'
                        : 'bg-slate-900 text-emerald-400 border-slate-800'
                    }`}
                  >
                    {allowDuplicates ? 'DUPLICATES: ON' : 'NO DUPLICATES'}
                  </button>
                </div>

                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[10px] font-display text-slate-400 uppercase truncate">
                    FEEDBACK LEDS
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHintMode((prev) => (prev === 'DIRECT' ? 'INDIRECT' : 'DIRECT'))
                    }
                    className={`h-9 px-2 rounded-none border-2 font-mono-tabular text-[11px] font-bold cursor-pointer transition-colors truncate ${
                      hintMode === 'DIRECT'
                        ? 'bg-sky-400 text-slate-950 border-black'
                        : 'bg-slate-900 text-amber-300 border-slate-800'
                    }`}
                  >
                    {hintMode === 'DIRECT' ? '1:1 DIRECT' : 'MIXED LEDS'}
                  </button>
                </div>
              </div>

              {/* Win Rule Selection: Fair Step-Count Chance vs First-to-Finish Race */}
              <div>
                <span className="block text-[10px] font-display text-slate-400 mb-1 uppercase">
                  ROUND WIN RULE
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWinRule('STEP_COUNT_FAIR')}
                    className={`p-2 rounded-none border-2 text-left transition-colors cursor-pointer ${
                      winRule === 'STEP_COUNT_FAIR'
                        ? 'bg-emerald-500/20 border-emerald-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-display text-[11px] font-bold text-emerald-300 mb-0.5">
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
                    className={`p-2 rounded-none border-2 text-left transition-colors cursor-pointer ${
                      winRule === 'FIRST_TO_FINISH'
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-display text-[11px] font-bold text-amber-300 mb-0.5">
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span>INSTANT SPEED RACE</span>
                    </div>
                    <p className="text-[10px] font-mono-tabular leading-snug text-slate-300">
                      First player to crack the code wins immediately!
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
                className="w-full h-11 rounded-none border-2 border-black bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-display font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:translate-y-0.5"
              >
                {connectionStatus === 'CONNECTING' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>GENERATING CODE...</span>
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
              className="p-3 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-display text-xs font-bold text-white uppercase">
                  2. JOIN FRIEND&apos;S CODE
                </span>
                <span className="text-[10px] text-slate-400 font-mono-tabular">
                  4-CHAR CODE
                </span>
              </div>

              <div className="flex items-center gap-2 w-full">
                <input
                  type="text"
                  maxLength={4}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="7X4K"
                  className="min-w-0 flex-1 h-11 px-2 rounded-none bg-slate-900 border-2 border-slate-700 font-mono-tabular text-lg font-extrabold tracking-[0.2em] text-amber-300 uppercase text-center focus:outline-none focus:border-orange-400"
                />
                <button
                  type="submit"
                  disabled={
                    joinCodeInput.trim().length < 4 || connectionStatus === 'CONNECTING'
                  }
                  style={{ boxShadow: '0 4px 0 #14532D' }}
                  className="h-11 px-4 rounded-none border-2 border-black bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-display font-bold text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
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
          <div className="flex flex-col gap-3.5">
            {/* Big 4-Character Room Code Display Card */}
            <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col items-center text-center">
              <div className="flex items-center justify-between w-full mb-1">
                <span className="text-[10px] font-mono-tabular text-slate-400 uppercase">
                  ROOM CODE · R{room.roundNumber} · {room.difficulty}
                </span>
                <button
                  type="button"
                  onClick={onReconnectRoom}
                  title="Refresh P2P connection after switching back from WhatsApp"
                  className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-mono-tabular text-emerald-400 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>SYNC LINK</span>
                </button>
              </div>

              <div className="my-1.5 font-pixel text-3xl font-bold tracking-[0.2em] text-amber-300">
                {room.code}
              </div>

              <p className="text-[11px] font-mono-tabular text-slate-300 mb-2.5">
                {room.players.length < 2
                  ? 'Send this code on WhatsApp, then switch back to this screen so your friend can join!'
                  : 'Both devices connected! Race is active.'}
              </p>

              {/* Active Room Rule Tags */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-mono-tabular text-emerald-400 mb-3">
                <span>{room.allowDuplicates ? 'DUPLICATES: ON' : 'NO DUPLICATES'}</span>
                <span>·</span>
                <span>{room.hintMode === 'DIRECT' ? '1:1 DIRECT' : 'MIXED LEDS'}</span>
                <span>·</span>
                <span>
                  {room.winRule === 'STEP_COUNT_FAIR'
                    ? 'FAIR STEP CHANCE'
                    : 'SPEED RACE'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="h-10 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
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
                  className="h-10 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>COPIED</span>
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
                <div className="p-2.5 rounded-none bg-amber-500/20 border-2 border-amber-400 text-amber-200 text-xs font-mono-tabular">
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
            <div className="grid grid-cols-2 gap-2">
              {/* Local Player */}
              <div className="p-3 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col justify-between min-w-0">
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
                  <div className="text-[10px] font-mono-tabular text-emerald-400 mt-1">
                    Solved in {localPlayer.solveSteps} steps
                  </div>
                )}
              </div>

              {/* Opponent Player */}
              <div className="p-3 rounded-none bg-slate-950 border-2 border-slate-800 flex flex-col justify-between min-w-0">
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
                      <div className="text-[10px] font-mono-tabular text-emerald-400 mt-1">
                        Solved in {opponent.solveSteps} steps
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col justify-center h-full text-[11px] font-mono-tabular text-slate-400">
                    <span>Waiting for friend to join...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Revealed Secret Code when Round Finished */}
            {room.status === 'FINISHED' && room.secretCode && (
              <div className="p-3 rounded-none bg-slate-950 border-2 border-emerald-500 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-display font-bold text-white uppercase truncate">
                    {room.winnerId === localPlayerId
                      ? 'VICTORY! YOU WON!'
                      : room.winnerId === 'TIE'
                      ? 'ROUND DRAW!'
                      : `${opponent?.name || 'OPPONENT'} WON!`}
                  </div>
                  <div className="text-[10px] font-mono-tabular text-slate-400">
                    Secret 4-Block Code
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {room.secretCode.map((c, idx) => {
                    const spec = CONSOLE_COLORS[c];
                    return (
                      <div
                        key={idx}
                        style={{
                          background: spec.hex,
                          boxShadow: `0 2px 0 ${spec.sideColor}`,
                        }}
                        className="w-6 h-6 sm:w-7 sm:h-7 rounded-none border-2 border-black flex items-center justify-center font-mono-tabular text-xs font-bold"
                      >
                        <span style={{ color: spec.textContrast }}>{spec.shortKey}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              {room.status === 'RACING' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-11 rounded-none border-2 border-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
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
                  className="flex-1 h-11 rounded-none border-2 border-black bg-orange-500 hover:bg-orange-400 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>NEXT ROUND</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="h-11 px-3.5 rounded-none border-2 border-black bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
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
