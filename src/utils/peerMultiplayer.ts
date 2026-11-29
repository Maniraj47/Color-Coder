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

export interface CreateRoomSettings {
  difficulty: DifficultyLevel;
  hintMode: HintMode;
  allowDuplicates: boolean;
  winRule: DuelWinRule;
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
 * Serverless Cross-Device WebRTC P2P Multiplayer Engine.
 * Supports configurable Difficulty, Duplicates, Hint Mode, and Win Rule:
 * - STEP_COUNT_FAIR: If Player A cracks the code in N steps (e.g. 5 or 6), Player B still gets up to N steps to beat or tie Player A!
 * - FIRST_TO_FINISH: Real-time speed race where the first person to find the code wins immediately.
 */
export class PeerDuelManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private isHost = false;
  private localPlayerId: string;
  private localPlayerName: string;
  private callbacks: PeerDuelCallbacks;

  private roomState: MultiplayerRoomState | null = null;
  private hostSecretCode: ColorId[] = [0, 1, 2, 3];

  constructor(
    localPlayerId: string,
    localPlayerName: string,
    callbacks: PeerDuelCallbacks
  ) {
    this.localPlayerId = localPlayerId;
    this.localPlayerName = localPlayerName;
    this.callbacks = callbacks;
  }

  public setPlayerName(name: string) {
    this.localPlayerName = name.trim() || 'Player';
    if (this.roomState) {
      const me = this.roomState.players.find((p) => p.id === this.localPlayerId);
      if (me) {
        me.name = this.localPlayerName;
        this.callbacks.onRoomUpdated({ ...this.roomState });
      }
    }
  }

  public cleanup() {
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
    this.roomState = null;
    this.isHost = false;
    this.callbacks.onConnectionStatusChange('IDLE');
  }

  public createRoom(settings: CreateRoomSettings, attempt = 0) {
    this.cleanup();
    this.isHost = true;
    this.callbacks.onError(null);
    this.callbacks.onConnectionStatusChange('CONNECTING');

    const code = generateShortCode();
    const peerId = `${PEER_PREFIX}${code}`;

    const peer = new Peer(peerId, { debug: 0 });
    this.peer = peer;

    peer.on('open', () => {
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

      this.callbacks.onConnectionStatusChange('CONNECTED');
      this.callbacks.onRoomUpdated({ ...this.roomState });
    });

    peer.on('connection', (incomingConn) => {
      if (this.conn && this.conn.open) {
        incomingConn.on('open', () => {
          incomingConn.send({
            type: 'room:error',
            message: 'This room already has 2 active players.',
          });
          setTimeout(() => incomingConn.close(), 300);
        });
        return;
      }

      this.conn = incomingConn;
      this.setupHostConnectionHandlers(incomingConn);
    });

    peer.on('error', (err: { type?: string }) => {
      if (err.type === 'unavailable-id' && attempt < 5) {
        this.createRoom(settings, attempt + 1);
        return;
      }
      this.callbacks.onConnectionStatusChange('IDLE');
      this.callbacks.onError(
        'Could not initialize P2P room. Please check your connection and try again.'
      );
    });
  }

  public joinRoom(rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    if (code.length !== 4) {
      this.callbacks.onError('Please enter a valid 4-character room code.');
      return;
    }

    this.cleanup();
    this.isHost = false;
    this.callbacks.onError(null);
    this.callbacks.onConnectionStatusChange('CONNECTING');

    const peer = new Peer({ debug: 0 });
    this.peer = peer;

    const connectedTimeout = window.setTimeout(() => {
      if (!this.roomState) {
        this.callbacks.onConnectionStatusChange('IDLE');
        this.callbacks.onError(
          `Room "${code}" not found or host device is offline.`
        );
      }
    }, 9000);

    peer.on('open', () => {
      const targetPeerId = `${PEER_PREFIX}${code}`;
      const conn = peer.connect(targetPeerId, { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        clearTimeout(connectedTimeout);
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
        if (this.roomState) {
          const hostP = this.roomState.players.find((p) => p.id !== this.localPlayerId);
          if (hostP) hostP.connected = false;
          this.callbacks.onRoomUpdated({ ...this.roomState });
          this.callbacks.onError('Host device disconnected from the duel.');
        }
      });

      conn.on('error', () => {
        clearTimeout(connectedTimeout);
        this.callbacks.onError(`Connection error with room "${code}".`);
      });
    });

    peer.on('error', (err: { type?: string }) => {
      clearTimeout(connectedTimeout);
      this.callbacks.onConnectionStatusChange('IDLE');
      if (err.type === 'peer-unavailable') {
        this.callbacks.onError(
          `Room "${code}" not found. Make sure Player 1 created the room first.`
        );
      } else {
        this.callbacks.onError(`Unable to connect to room "${code}".`);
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

        if (existingIdx >= 0) {
          this.roomState.players[existingIdx] = guestPlayer;
        } else {
          this.roomState.players = [this.roomState.players[0], guestPlayer];
        }

        this.hostStartRound();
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
    // If Person A solves in N steps (e.g. 5 or 6 steps), Person B gets a chance to find it in <= N steps!
    // Check if either player solved it first
    const solvedPlayers = players.filter((p) => p.solved);
    if (solvedPlayers.length === 1) {
      const solver = solvedPlayers[0];
      const other = players.find((p) => p.id !== solver.id)!;
      const solverSteps = solver.solveSteps || solver.currentRow;

      this.roomState.firstSolverId = solver.id;
      this.roomState.targetStepsToBeat = solverSteps;

      // Has the other player already used >= solverSteps attempts without solving, or failed?
      if (other.failed || other.currentRow >= solverSteps) {
        other.failed = true;
        this.roomState.status = 'FINISHED';
        this.roomState.winnerId = solver.id;
        this.roomState.secretCode = [...this.hostSecretCode];
        return;
      }
      // Otherwise, the round continues so Person B gets their remaining attempts up to solverSteps!
      return;
    }

    if (solvedPlayers.length === 2) {
      // Both players solved the code! Compare step counts first, then solve time as tie-breaker
      const s1 = p1.solveSteps || p1.currentRow;
      const s2 = p2.solveSteps || p2.currentRow;
      this.roomState.status = 'FINISHED';
      this.roomState.secretCode = [...this.hostSecretCode];

      if (s1 < s2) {
        this.roomState.winnerId = p1.id;
      } else if (s2 < s1) {
        this.roomState.winnerId = p2.id;
      } else {
        // Both solved in the exact same number of steps! Compare time or call tie
        const t1 = p1.solveTimeMs || Infinity;
        const t2 = p2.solveTimeMs || Infinity;
        this.roomState.winnerId = t1 <= t2 ? p1.id : p2.id;
      }
      return;
    }

    // Neither solved yet; check if both exhausted all 10 rows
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
      // Player B reached the step limit set by Player A without cracking the code
      player.failed = true;
    }

    this.evaluateRoundCompletion();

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
      this.callbacks.onRoomUpdated(room);
      return;
    }

    if (data.type === 'host:round_finished') {
      const room = data.room as MultiplayerRoomState;
      this.roomState = room;
      this.callbacks.onRoundFinished(room);
      return;
    }
  }

  public submitGuess(guess: ColorId[]) {
    if (!this.roomState || this.roomState.status !== 'RACING') return;
    if (this.isHost) {
      this.hostProcessPlayerGuess(this.localPlayerId, guess);
    } else {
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
