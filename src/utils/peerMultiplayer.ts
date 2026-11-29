import Peer, { DataConnection } from 'peerjs';
import {
  ColorId,
  DifficultyLevel,
  DuelWinRule,
  FeedbackType,
  HintMode,
  MultiplayerPlayerInfo,
  MultiplayerRoomState,
  TOTAL_GUESS_ROWS,
} from '../types/game';
import { evaluateGuessRow, generateRandomSecretCode } from './gameLogic';

const PEER_PREFIX = 'super-decoder-3d-v2-';
const P2P_SESSION_STORAGE_KEY = 'sd_p2p_active_session_v2';

export interface CreateRoomSettings {
  difficulty: DifficultyLevel;
  hintMode: HintMode;
  allowDuplicates: boolean;
  winRule: DuelWinRule;
}

interface PersistedP2PSession {
  isHost: boolean;
  code: string;
  roomState: MultiplayerRoomState;
  hostSecretCode: ColorId[];
  updatedAt: number;
}

export interface PeerDuelCallbacks {
  onRoomUpdated: (room: MultiplayerRoomState | null) => void;
  onRoundStarted: (room: MultiplayerRoomState) => void;
  onGuessEvaluated: (result: {
    rowIndex: number;
    guess: ColorId[];
    feedback: FeedbackType[];
    solved: boolean;
    failed: boolean;
    secretCode?: ColorId[];
  }) => void;
  onRoundFinished: (room: MultiplayerRoomState) => void;
  onError: (msg: string | null) => void;
  onConnectionStatusChange: (status: 'IDLE' | 'CONNECTING' | 'CONNECTED') => void;
}

function generateShortCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Serverless Cross-Device WebRTC P2P Multiplayer Engine with Mobile App-Switch Resilience.
 * When a player switches from their browser to WhatsApp/Messages to share the 4-character code
 * and returns, `visibilitychange` & `focus` listeners automatically reclaim the exact same
 * 4-character Room Code and resync state so the room never dies or fails to join!
 */
export class PeerDuelManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private isHost = false;
  private activeCode: string | null = null;
  private intentionalLeave = false;
  private localPlayerId: string;
  private localPlayerName: string;
  private callbacks: PeerDuelCallbacks;

  private roomState: MultiplayerRoomState | null = null;
  private hostSecretCode: ColorId[] = [0, 1, 2, 3];
  private reconnectTimer: number | null = null;
  private retryCount = 0;

  private handleVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      this.ensureConnectionAlive();
    }
  };

  constructor(
    localPlayerId: string,
    localPlayerName: string,
    callbacks: PeerDuelCallbacks
  ) {
    this.localPlayerId = localPlayerId;
    this.localPlayerName = localPlayerName;
    this.callbacks = callbacks;

    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityOrFocus);
      window.addEventListener('focus', this.handleVisibilityOrFocus);
      window.addEventListener('online', this.handleVisibilityOrFocus);
    }

    // Check if there is an active P2P session from within the last 30 minutes (e.g. mobile browser tab reload after WhatsApp switch)
    this.tryRestoreSessionFromStorage();
  }

  private saveSessionToStorage() {
    if (!this.roomState || !this.activeCode || this.intentionalLeave) return;
    try {
      const payload: PersistedP2PSession = {
        isHost: this.isHost,
        code: this.activeCode,
        roomState: this.roomState,
        hostSecretCode: this.hostSecretCode,
        updatedAt: Date.now(),
      };
      sessionStorage.setItem(P2P_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }

  private clearSavedSession() {
    try {
      sessionStorage.removeItem(P2P_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  private tryRestoreSessionFromStorage() {
    try {
      const raw = sessionStorage.getItem(P2P_SESSION_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as PersistedP2PSession;
      // Expire after 30 minutes
      if (!saved || Date.now() - saved.updatedAt > 30 * 60 * 1000) {
        this.clearSavedSession();
        return;
      }

      this.isHost = saved.isHost;
      this.activeCode = saved.code;
      this.roomState = saved.roomState;
      this.hostSecretCode = saved.hostSecretCode;
      this.intentionalLeave = false;

      this.callbacks.onRoomUpdated({ ...this.roomState });

      if (this.isHost) {
        this.bindHostPeer(saved.code, true);
      } else {
        this.connectGuestToCode(saved.code, true);
      }
    } catch {
      this.clearSavedSession();
    }
  }

  /**
   * Called automatically when the user switches back from WhatsApp / another app to the browser.
   */
  public ensureConnectionAlive() {
    if (this.intentionalLeave || !this.activeCode || !this.roomState) return;

    if (this.isHost) {
      if (!this.peer || this.peer.destroyed) {
        this.bindHostPeer(this.activeCode, true);
      } else if (this.peer.disconnected) {
        try {
          this.peer.reconnect();
        } catch {
          this.bindHostPeer(this.activeCode, true);
        }
      }
    } else {
      // Guest check
      if (!this.peer || this.peer.destroyed || !this.conn || !this.conn.open) {
        this.connectGuestToCode(this.activeCode, true);
      }
    }
  }

  public setPlayerName(name: string) {
    this.localPlayerName = name.trim() || 'Player';
    if (this.roomState) {
      const me = this.roomState.players.find((p) => p.id === this.localPlayerId);
      if (me) {
        me.name = this.localPlayerName;
        this.saveSessionToStorage();
        this.callbacks.onRoomUpdated({ ...this.roomState });
      }
    }
  }

  private destroyPeerOnly() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      this.conn?.close();
    } catch {
      // ignore
    }
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
    this.conn = null;
    this.peer = null;
  }

  public cleanup() {
    this.intentionalLeave = true;
    this.destroyPeerOnly();
    this.roomState = null;
    this.activeCode = null;
    this.isHost = false;
    this.clearSavedSession();
    this.callbacks.onConnectionStatusChange('IDLE');
  }

  public destroyListeners() {
    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityOrFocus);
      window.removeEventListener('focus', this.handleVisibilityOrFocus);
      window.removeEventListener('online', this.handleVisibilityOrFocus);
    }
    this.destroyPeerOnly();
  }

  public createRoom(settings: CreateRoomSettings, attempt = 0) {
    this.destroyPeerOnly();
    this.intentionalLeave = false;
    this.isHost = true;
    this.callbacks.onError(null);
    this.callbacks.onConnectionStatusChange('CONNECTING');

    const code = generateShortCode();
    this.activeCode = code;
    this.hostSecretCode = generateRandomSecretCode(settings.allowDuplicates);

    const hostPlayer: MultiplayerPlayerInfo = {
      id: this.localPlayerId,
      name: this.localPlayerName,
      connected: true,
      currentRow: 0,
      solved: false,
      failed: false,
      solveSteps: null,
      solveTimeMs: null,
      rowHistory: [],
    };

    this.roomState = {
      code,
      hostId: this.localPlayerId,
      status: 'WAITING',
      difficulty: settings.difficulty,
      hintMode: settings.hintMode,
      allowDuplicates: settings.allowDuplicates,
      winRule: settings.winRule,
      roundNumber: 1,
      startTimeMs: null,
      winnerId: null,
      firstSolverId: null,
      targetStepsToBeat: null,
      players: [hostPlayer],
    };

    this.bindHostPeer(code, false, settings, attempt);
  }

  private bindHostPeer(
    code: string,
    isReclaiming: boolean,
    settings?: CreateRoomSettings,
    attempt = 0
  ) {
    this.destroyPeerOnly();
    const peerId = `${PEER_PREFIX}${code}`;

    const peer = new Peer(peerId, {
      debug: 0,
      pingInterval: 5000,
    });
    this.peer = peer;

    peer.on('open', () => {
      this.retryCount = 0;
      if (this.roomState) {
        const me = this.roomState.players.find((p) => p.id === this.localPlayerId);
        if (me) me.connected = true;
        this.saveSessionToStorage();
        this.callbacks.onConnectionStatusChange('CONNECTED');
        this.callbacks.onError(null);
        this.callbacks.onRoomUpdated({ ...this.roomState });
      }
    });

    peer.on('connection', (incomingConn) => {
      // Replace any stale connection or accept guest reconnection smoothly
      if (this.conn && this.conn.open && this.conn !== incomingConn) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
      }
      this.conn = incomingConn;
      this.setupHostConnectionHandlers(incomingConn);
    });

    peer.on('disconnected', () => {
      if (this.intentionalLeave) return;
      // Automatically reconnect to signaling server if mobile browser briefly backgrounded
      try {
        peer.reconnect();
      } catch {
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionalLeave && this.activeCode) {
            this.bindHostPeer(this.activeCode, true);
          }
        }, 1500);
      }
    });

    peer.on('error', (err: { type?: string }) => {
      if (this.intentionalLeave) return;

      if (err.type === 'unavailable-id') {
        if (!isReclaiming && settings && attempt < 5) {
          // Initial creation collision: pick a new code
          this.createRoom(settings, attempt + 1);
          return;
        }
        // Reclaiming existing code after switching back from WhatsApp:
        // The signaling server may take 1-2 seconds to release the old socket. Retry automatically!
        if (this.retryCount < 6) {
          this.retryCount += 1;
          this.reconnectTimer = window.setTimeout(() => {
            if (!this.intentionalLeave && this.activeCode) {
              this.bindHostPeer(this.activeCode, true);
            }
          }, 1200);
          return;
        }
      }

      // Auto-retry on network/disconnected errors
      if (this.retryCount < 5 && this.activeCode) {
        this.retryCount += 1;
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionalLeave && this.activeCode) {
            this.bindHostPeer(this.activeCode, true);
          }
        }, 1500);
        return;
      }

      this.callbacks.onConnectionStatusChange('IDLE');
    });
  }

  public joinRoom(rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    if (code.length !== 4) {
      this.callbacks.onError('Please enter a valid 4-character room code.');
      return;
    }

    this.intentionalLeave = false;
    this.isHost = false;
    this.activeCode = code;
    this.retryCount = 0;
    this.callbacks.onError(null);
    this.callbacks.onConnectionStatusChange('CONNECTING');

    this.connectGuestToCode(code, false);
  }

  private connectGuestToCode(code: string, isSilentReconnect: boolean) {
    this.destroyPeerOnly();

    const peer = new Peer({
      debug: 0,
      pingInterval: 5000,
    });
    this.peer = peer;

    const connectedTimeout = window.setTimeout(() => {
      if (this.intentionalLeave) return;
      if (!this.conn || !this.conn.open) {
        if (this.retryCount < 4) {
          this.retryCount += 1;
          this.connectGuestToCode(code, isSilentReconnect);
          return;
        }
        this.callbacks.onConnectionStatusChange('IDLE');
        if (!isSilentReconnect) {
          this.callbacks.onError(
            `Waiting for Host of room "${code}". If your friend just shared the code on WhatsApp, ask them to switch back to the game tab!`
          );
        }
      }
    }, 6000);

    peer.on('open', () => {
      const targetPeerId = `${PEER_PREFIX}${code}`;
      const conn = peer.connect(targetPeerId, { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        clearTimeout(connectedTimeout);
        this.retryCount = 0;
        this.callbacks.onError(null);
        this.callbacks.onConnectionStatusChange('CONNECTED');
        conn.send({
          type: 'guest:hello',
          playerId: this.localPlayerId,
          playerName: this.localPlayerName,
        });
      });

      conn.on('data', (rawData) => {
        this.handleGuestIncomingMessage(rawData);
      });

      conn.on('close', () => {
        if (this.intentionalLeave) return;
        // Host may have switched to WhatsApp momentarily; keep room alive and retry silently
        if (this.roomState) {
          const hostP = this.roomState.players.find((p) => p.id !== this.localPlayerId);
          if (hostP) hostP.connected = false;
          this.callbacks.onRoomUpdated({ ...this.roomState });
        }
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionalLeave && this.activeCode) {
            this.connectGuestToCode(this.activeCode, true);
          }
        }, 2000);
      });

      conn.on('error', () => {
        clearTimeout(connectedTimeout);
      });
    });

    peer.on('disconnected', () => {
      if (this.intentionalLeave) return;
      try {
        peer.reconnect();
      } catch {
        // ignore
      }
    });

    peer.on('error', (err: { type?: string }) => {
      clearTimeout(connectedTimeout);
      if (this.intentionalLeave) return;

      // If host is briefly on WhatsApp, retry automatically up to 5 times before showing a message
      if (err.type === 'peer-unavailable' && this.retryCount < 5) {
        this.retryCount += 1;
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionalLeave && this.activeCode) {
            this.connectGuestToCode(this.activeCode, isSilentReconnect);
          }
        }, 1600);
        return;
      }

      this.callbacks.onConnectionStatusChange('IDLE');
      if (!isSilentReconnect) {
        this.callbacks.onError(
          `Could not reach room "${code}" yet. Make sure Player 1 has the game open on their screen, then tap JOIN DUEL again.`
        );
      }
    });
  }

  private setupHostConnectionHandlers(conn: DataConnection) {
    conn.on('data', (rawData) => {
      const data = rawData as Record<string, unknown>;
      if (!this.roomState) return;

      if (data.type === 'guest:hello') {
        const guestId = String(data.playerId || 'guest_2');
        const guestName = String(data.playerName || 'Player 2').slice(0, 16);

        const existingIdx = this.roomState.players.findIndex((p) => p.id === guestId);
        if (existingIdx >= 0) {
          // Guest reconnected after switching apps! Restore their exact progress without resetting the round
          this.roomState.players[existingIdx].connected = true;
          this.roomState.players[existingIdx].name = guestName;
          this.saveSessionToStorage();

          const snapshot = {
            ...this.roomState,
            players: [...this.roomState.players],
          };
          conn.send({
            type: 'host:room_state',
            room: snapshot,
          });
          this.callbacks.onRoomUpdated(snapshot);
          return;
        }

        const guestPlayer: MultiplayerPlayerInfo = {
          id: guestId,
          name: guestName,
          connected: true,
          currentRow: 0,
          solved: false,
          failed: false,
          solveSteps: null,
          solveTimeMs: null,
          rowHistory: [],
        };

        this.roomState.players = [this.roomState.players[0], guestPlayer];

        if (this.roomState.status === 'WAITING') {
          this.hostStartRound();
        } else {
          this.saveSessionToStorage();
          const snapshot = {
            ...this.roomState,
            players: [...this.roomState.players],
          };
          conn.send({
            type: 'host:room_state',
            room: snapshot,
          });
          this.callbacks.onRoomUpdated(snapshot);
        }
        return;
      }

      if (data.type === 'guest:submit_guess') {
        const guess = data.guess as ColorId[];
        const guestId = String(data.playerId);
        this.hostProcessPlayerGuess(guestId, guess);
        return;
      }

      if (data.type === 'guest:request_next_round') {
        this.startNextRound();
        return;
      }
    });

    conn.on('close', () => {
      if (this.roomState && this.roomState.players.length > 1) {
        this.roomState.players[1].connected = false;
        this.saveSessionToStorage();
        this.callbacks.onRoomUpdated({ ...this.roomState });
      }
    });
  }

  private hostStartRound() {
    if (!this.roomState) return;
    this.hostSecretCode = generateRandomSecretCode(this.roomState.allowDuplicates);
    this.roomState.status = 'RACING';
    this.roomState.startTimeMs = Date.now();
    this.roomState.winnerId = null;
    this.roomState.firstSolverId = null;
    this.roomState.targetStepsToBeat = null;
    this.roomState.secretCode = undefined;

    this.roomState.players = this.roomState.players.map((p) => ({
      ...p,
      currentRow: 0,
      solved: false,
      failed: false,
      solveSteps: null,
      solveTimeMs: null,
      rowHistory: [],
    }));

    this.saveSessionToStorage();

    const snapshot = { ...this.roomState, players: [...this.roomState.players] };
    this.conn?.send({
      type: 'host:round_started',
      room: snapshot,
    });
    this.callbacks.onRoundStarted(snapshot);
  }

  private evaluateRoundCompletion() {
    if (!this.roomState) return;
    const players = this.roomState.players;
    const p1 = players[0];
    const p2 = players[1];

    if (!p1 || !p2) return;

    if (this.roomState.winRule === 'FIRST_TO_FINISH') {
      const solver = players.find((p) => p.solved);
      if (solver) {
        this.roomState.status = 'FINISHED';
        this.roomState.winnerId = solver.id;
        this.roomState.secretCode = [...this.hostSecretCode];
        return;
      }
      if (p1.failed && p2.failed) {
        this.roomState.status = 'FINISHED';
        this.roomState.winnerId = 'TIE';
        this.roomState.secretCode = [...this.hostSecretCode];
      }
      return;
    }

    // STEP_COUNT_FAIR Rule:
    const solvedPlayers = players.filter((p) => p.solved);
    if (solvedPlayers.length === 1) {
      const solver = solvedPlayers[0];
      const other = players.find((p) => p.id !== solver.id)!;
      const solverSteps = solver.solveSteps || solver.currentRow;

      this.roomState.firstSolverId = solver.id;
      this.roomState.targetStepsToBeat = solverSteps;

      if (other.failed || other.currentRow >= solverSteps) {
        other.failed = true;
        this.roomState.status = 'FINISHED';
        this.roomState.winnerId = solver.id;
        this.roomState.secretCode = [...this.hostSecretCode];
        return;
      }
      return;
    }

    if (solvedPlayers.length === 2) {
      const s1 = p1.solveSteps || p1.currentRow;
      const s2 = p2.solveSteps || p2.currentRow;
      this.roomState.status = 'FINISHED';
      this.roomState.secretCode = [...this.hostSecretCode];

      if (s1 < s2) {
        this.roomState.winnerId = p1.id;
      } else if (s2 < s1) {
        this.roomState.winnerId = p2.id;
      } else {
        const t1 = p1.solveTimeMs || Infinity;
        const t2 = p2.solveTimeMs || Infinity;
        this.roomState.winnerId = t1 <= t2 ? p1.id : p2.id;
      }
      return;
    }

    if (p1.failed && p2.failed) {
      this.roomState.status = 'FINISHED';
      this.roomState.winnerId = 'TIE';
      this.roomState.secretCode = [...this.hostSecretCode];
    }
  }

  private hostProcessPlayerGuess(playerId: string, guess: ColorId[]) {
    if (!this.roomState || this.roomState.status !== 'RACING') return;
    const player = this.roomState.players.find((p) => p.id === playerId);
    if (!player || player.solved || player.failed) return;

    const feedback = evaluateGuessRow(
      this.hostSecretCode,
      guess,
      this.roomState.hintMode
    );
    player.rowHistory = [...player.rowHistory, feedback];
    player.currentRow = player.rowHistory.length;

    const isSolved = feedback.every((f) => f === 'EXACT');
    const elapsed = this.roomState.startTimeMs
      ? Date.now() - this.roomState.startTimeMs
      : 0;

    if (isSolved) {
      player.solved = true;
      player.solveSteps = player.currentRow;
      player.solveTimeMs = elapsed;
    } else if (player.currentRow >= TOTAL_GUESS_ROWS) {
      player.failed = true;
    } else if (
      this.roomState.winRule === 'STEP_COUNT_FAIR' &&
      this.roomState.targetStepsToBeat !== null &&
      player.currentRow >= this.roomState.targetStepsToBeat
    ) {
      player.failed = true;
    }

    this.evaluateRoundCompletion();
    this.saveSessionToStorage();

    const currentStatus = this.roomState.status as MultiplayerRoomState['status'];
    const rowIndex = player.currentRow - 1;
    const guessPayload = {
      rowIndex,
      guess,
      feedback,
      solved: isSolved,
      failed: player.failed,
      secretCode:
        currentStatus === 'FINISHED' || player.failed || player.solved
          ? [...this.hostSecretCode]
          : undefined,
    };

    if (playerId === this.localPlayerId) {
      this.callbacks.onGuessEvaluated(guessPayload);
    } else {
      this.conn?.send({
        type: 'host:guess_result',
        result: guessPayload,
      });
    }

    const roomSnapshot: MultiplayerRoomState = {
      ...this.roomState,
      players: this.roomState.players.map((p) => ({ ...p })),
    };

    if (currentStatus === 'FINISHED') {
      this.conn?.send({
        type: 'host:round_finished',
        room: roomSnapshot,
      });
      this.callbacks.onRoundFinished(roomSnapshot);
    } else {
      this.conn?.send({
        type: 'host:room_state',
        room: roomSnapshot,
      });
      this.callbacks.onRoomUpdated(roomSnapshot);
    }
  }

  private handleGuestIncomingMessage(rawData: unknown) {
    const data = rawData as Record<string, unknown>;
    if (!data || typeof data.type !== 'string') return;

    if (data.type === 'room:error') {
      this.callbacks.onError(String(data.message || 'Room error'));
      return;
    }

    if (data.type === 'host:round_started') {
      const room = data.room as MultiplayerRoomState;
      this.roomState = room;
      this.saveSessionToStorage();
      this.callbacks.onRoundStarted(room);
      return;
    }

    if (data.type === 'host:guess_result') {
      const result = data.result as {
        rowIndex: number;
        guess: ColorId[];
        feedback: FeedbackType[];
        solved: boolean;
        failed: boolean;
        secretCode?: ColorId[];
      };
      this.callbacks.onGuessEvaluated(result);
      return;
    }

    if (data.type === 'host:room_state') {
      const room = data.room as MultiplayerRoomState;
      this.roomState = room;
      this.saveSessionToStorage();
      this.callbacks.onRoomUpdated(room);
      return;
    }

    if (data.type === 'host:round_finished') {
      const room = data.room as MultiplayerRoomState;
      this.roomState = room;
      this.saveSessionToStorage();
      this.callbacks.onRoundFinished(room);
      return;
    }
  }

  public submitGuess(guess: ColorId[]) {
    if (!this.roomState || this.roomState.status !== 'RACING') return;
    if (this.isHost) {
      this.hostProcessPlayerGuess(this.localPlayerId, guess);
    } else {
      this.ensureConnectionAlive();
      this.conn?.send({
        type: 'guest:submit_guess',
        playerId: this.localPlayerId,
        guess,
      });
    }
  }

  public startNextRound() {
    if (!this.roomState) return;
    if (this.isHost) {
      this.roomState.roundNumber += 1;
      this.hostStartRound();
    } else {
      this.ensureConnectionAlive();
      this.conn?.send({
        type: 'guest:request_next_round',
      });
    }
  }

  public leaveRoom() {
    this.cleanup();
    this.callbacks.onRoomUpdated(null);
  }
}
