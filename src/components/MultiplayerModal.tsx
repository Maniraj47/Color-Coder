import React, { useState } from 'react';
import {
  CONSOLE_COLORS,
  HintMode,
  MultiplayerRoomState,
} from '../types/game';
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
  defaultHintMode: HintMode;
  onCreateRoom: (hintMode: HintMode) => void;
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
  defaultHintMode,
  onCreateRoom,
  onJoinRoom,
  onStartNextRound,
  onLeaveRoom,
}) => {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [selectedHintMode, setSelectedHintMode] = useState<HintMode>(defaultHintMode);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 text-slate-100 p-5 sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                2-Device Code Duel
              </h2>
              <p className="text-xs text-slate-400">
                Direct P2P Device Link · Works on Phones & Laptops
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {!room ? (
          /* STATE 1: CREATE OR JOIN A ROOM */
          <div className="flex flex-col gap-4">
            {/* Player Nickname Input */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Your Player Name
              </label>
              <input
                type="text"
                maxLength={16}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* Option A: Create Room & Get Code */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-white">
                  1. Host a New Duel Room
                </span>
                <span className="text-xs text-orange-400 font-mono-tabular">
                  Generates 4-Digit Code
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedHintMode('INDIRECT')}
                  className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-medium border transition-colors ${
                    selectedHintMode === 'INDIRECT'
                      ? 'bg-slate-800 border-orange-500/60 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  Standard Hints (Mix)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedHintMode('DIRECT')}
                  className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-medium border transition-colors ${
                    selectedHintMode === 'DIRECT'
                      ? 'bg-slate-800 border-orange-500/60 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  Easy Hints (1-to-1)
                </button>
              </div>

              <button
                type="button"
                disabled={connectionStatus === 'CONNECTING'}
                onClick={() => onCreateRoom(selectedHintMode)}
                className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
              >
                {connectionStatus === 'CONNECTING' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Room Code...</span>
                  </>
                ) : (
                  <>
                    <span>Get Room Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Option B: Enter Friend's Code */}
            <form
              onSubmit={handleJoinSubmit}
              className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-white">
                  2. Have a Code? Enter It Here
                </span>
                <span className="text-xs text-slate-400">Join Friend&apos;s Device</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="E.G. 7X4K"
                  className="flex-1 h-12 px-4 rounded-xl bg-slate-900 border border-slate-700 font-mono-tabular text-lg font-extrabold tracking-[0.25em] text-amber-300 uppercase text-center focus:outline-none focus:border-orange-400"
                />
                <button
                  type="submit"
                  disabled={
                    joinCodeInput.trim().length < 4 || connectionStatus === 'CONNECTING'
                  }
                  className="h-12 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  {connectionStatus === 'CONNECTING' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : null}
                  <span>Join Duel</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* STATE 2: ACTIVE ROOM LOBBY OR ROUND SUMMARY */
          <div className="flex flex-col gap-4">
            {/* Big 4-Character Room Code Display Card */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center text-center">
              <span className="text-xs font-mono-tabular text-slate-400 uppercase tracking-wider">
                ROOM CONNECTION CODE · ROUND {room.roundNumber}
              </span>
              <div className="my-2 font-mono-tabular text-4xl font-extrabold tracking-[0.25em] text-amber-300">
                {room.code}
              </div>
              <p className="text-xs text-slate-400 mb-3">
                {room.players.length < 2
                  ? 'Enter this 4-character code on the second phone or laptop to start the round automatically.'
                  : 'Both devices linked! First player to decode all 4 colors wins.'}
              </p>

              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Code Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Copy Invite Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Head-to-Head Players Card */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Local Player */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-sky-400 truncate">
                    {localPlayer?.name || playerName} (You)
                  </span>
                  {room.winnerId === localPlayerId && (
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                </div>
                <div className="text-xs font-mono-tabular text-slate-300">
                  Attempt: <strong>{localPlayer?.currentRow || 0}/10</strong>
                </div>
                {localPlayer?.solveTimeMs && (
                  <div className="text-[11px] font-mono-tabular text-emerald-400 mt-1">
                    Solved in {(localPlayer.solveTimeMs / 1000).toFixed(1)}s
                  </div>
                )}
              </div>

              {/* Opponent Player */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between">
                {opponent ? (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-orange-400 truncate">
                        {opponent.name}
                      </span>
                      {room.winnerId === opponent.id && (
                        <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs font-mono-tabular text-slate-300">
                      Attempt: <strong>{opponent.currentRow}/10</strong>
                    </div>
                    {opponent.solveTimeMs && (
                      <div className="text-[11px] font-mono-tabular text-emerald-400 mt-1">
                        Solved in {(opponent.solveTimeMs / 1000).toFixed(1)}s
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col justify-center h-full text-xs text-slate-400">
                    <span>Waiting for Player 2 to enter code...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Revealed Secret Code when Round Finished */}
            {room.status === 'FINISHED' && room.secretCode && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">
                    {room.winnerId === localPlayerId
                      ? 'Victory! You solved it first!'
                      : room.winnerId === 'TIE'
                      ? 'Round Draw — Out of Attempts'
                      : `${opponent?.name || 'Opponent'} solved it first!`}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Secret Combination Revealed
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {room.secretCode.map((c, idx) => {
                    const spec = CONSOLE_COLORS[c];
                    return (
                      <div
                        key={idx}
                        style={{ background: spec.topGradient }}
                        className="w-7 h-7 rounded-lg border border-white/40"
                      />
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
                  className="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
                >
                  Return to Console Race
                </button>
              )}

              {room.status === 'FINISHED' && (
                <button
                  type="button"
                  onClick={() => {
                    onStartNextRound();
                    onClose();
                  }}
                  className="flex-1 h-11 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Next Round</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="h-11 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Leave Room</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
