import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ColorId = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type FeedbackType = 'EXACT' | 'MISPLACED' | 'NONE';
type HintMode = 'DIRECT' | 'INDIRECT';

interface PlayerProgress {
  id: string;
  name: string;
  connected: boolean;
  currentRow: number;
  solved: boolean;
  failed: boolean;
  solveTimeMs: number | null;
  rowHistory: FeedbackType[][];
}

interface RoomState {
  code: string;
  hostId: string;
  status: 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
  hintMode: HintMode;
  allowDuplicates: boolean;
  secretCode: ColorId[];
  roundNumber: number;
  startTimeMs: number | null;
  winnerId: string | 'TIE' | null;
  players: Map<string, { ws: WebSocket; info: PlayerProgress }>;
}

const rooms = new Map<string, RoomState>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return '7X4K';
}

function generateSecretCode(allowDuplicates: boolean): ColorId[] {
  const pool: ColorId[] = [0, 1, 2, 3, 4, 5, 6];
  if (!allowDuplicates) {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 4);
  }
  return [
    pool[Math.floor(Math.random() * 7)],
    pool[Math.floor(Math.random() * 7)],
    pool[Math.floor(Math.random() * 7)],
    pool[Math.floor(Math.random() * 7)],
  ];
}

function evaluateGuess(
  secret: ColorId[],
  guess: ColorId[],
  hintMode: HintMode
): FeedbackType[] {
  const result: FeedbackType[] = ['NONE', 'NONE', 'NONE', 'NONE'];
  const secretUsed = [false, false, false, false];
  const guessUsed = [false, false, false, false];

  // First pass: EXACT matches (Green)
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) {
      result[i] = 'EXACT';
      secretUsed[i] = true;
      guessUsed[i] = true;
    }
  }

  // Second pass: MISPLACED matches (White)
  for (let i = 0; i < 4; i++) {
    if (guessUsed[i]) continue;
    for (let j = 0; j < 4; j++) {
      if (!secretUsed[j] && guess[i] === secret[j]) {
        result[i] = 'MISPLACED';
        secretUsed[j] = true;
        guessUsed[i] = true;
        break;
      }
    }
  }

  if (hintMode === 'DIRECT') {
    return result;
  }

  // Indirect mode sorts EXACT first, then MISPLACED, then NONE
  const order: Record<FeedbackType, number> = { EXACT: 0, MISPLACED: 1, NONE: 2 };
  return [...result].sort((a, b) => order[a] - order[b]);
}

function serializeRoom(room: RoomState, includeSecret = false) {
  const playersList: PlayerProgress[] = [];
  room.players.forEach((p) => {
    playersList.push(p.info);
  });

  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    hintMode: room.hintMode,
    allowDuplicates: room.allowDuplicates,
    roundNumber: room.roundNumber,
    startTimeMs: room.startTimeMs,
    winnerId: room.winnerId,
    players: playersList,
    secretCode: includeSecret || room.status === 'FINISHED' ? room.secretCode : undefined,
  };
}

function broadcastRoom(room: RoomState, eventType = 'room:state') {
  const payload = JSON.stringify({
    type: eventType,
    room: serializeRoom(room, room.status === 'FINISHED'),
  });
  room.players.forEach(({ ws }) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  });
}

function startRoundForRoom(room: RoomState) {
  room.secretCode = generateSecretCode(room.allowDuplicates);
  room.status = 'RACING';
  room.startTimeMs = Date.now();
  room.winnerId = null;

  room.players.forEach((p) => {
    p.info.currentRow = 0;
    p.info.solved = false;
    p.info.failed = false;
    p.info.solveTimeMs = null;
    p.info.rowHistory = [];
  });

  broadcastRoom(room, 'round:started');
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', activeRooms: rooms.size });
  });

  wss.on('connection', (ws: WebSocket) => {
    let currentRoomCode: string | null = null;
    let currentPlayerId: string | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        const { type } = msg;

        if (type === 'room:create') {
          const playerId = String(msg.playerId || `p_${Math.random().toString(36).slice(2, 8)}`);
          const playerName = String(msg.playerName || 'Player 1').slice(0, 18);
          const hintMode: HintMode = msg.hintMode === 'DIRECT' ? 'DIRECT' : 'INDIRECT';
          const allowDuplicates = Boolean(msg.allowDuplicates);

          const code = generateRoomCode();
          const playerInfo: PlayerProgress = {
            id: playerId,
            name: playerName,
            connected: true,
            currentRow: 0,
            solved: false,
            failed: false,
            solveTimeMs: null,
            rowHistory: [],
          };

          const room: RoomState = {
            code,
            hostId: playerId,
            status: 'WAITING',
            hintMode,
            allowDuplicates,
            secretCode: generateSecretCode(allowDuplicates),
            roundNumber: 1,
            startTimeMs: null,
            winnerId: null,
            players: new Map([[playerId, { ws, info: playerInfo }]]),
          };

          rooms.set(code, room);
          currentRoomCode = code;
          currentPlayerId = playerId;

          ws.send(
            JSON.stringify({
              type: 'room:joined',
              playerId,
              room: serializeRoom(room),
            })
          );
          return;
        }

        if (type === 'room:join') {
          const code = String(msg.roomCode || '').trim().toUpperCase();
          const playerId = String(msg.playerId || `p_${Math.random().toString(36).slice(2, 8)}`);
          const playerName = String(msg.playerName || 'Player 2').slice(0, 18);

          const room = rooms.get(code);
          if (!room) {
            ws.send(
              JSON.stringify({
                type: 'room:error',
                message: `Room "${code}" not found. Check the 4-character code.`,
              })
            );
            return;
          }

          const existingPlayer = room.players.get(playerId);
          if (!existingPlayer && room.players.size >= 2) {
            // Check if any player is disconnected and can be replaced
            let disconnectedId: string | null = null;
            room.players.forEach((p, id) => {
              if (!p.info.connected) disconnectedId = id;
            });
            if (disconnectedId) {
              room.players.delete(disconnectedId);
            } else {
              ws.send(
                JSON.stringify({
                  type: 'room:error',
                  message: `Room "${code}" already has 2 active players.`,
                })
              );
              return;
            }
          }

          if (existingPlayer) {
            existingPlayer.ws = ws;
            existingPlayer.info.connected = true;
          } else {
            room.players.set(playerId, {
              ws,
              info: {
                id: playerId,
                name: playerName,
                connected: true,
                currentRow: 0,
                solved: false,
                failed: false,
                solveTimeMs: null,
                rowHistory: [],
              },
            });
          }

          currentRoomCode = code;
          currentPlayerId = playerId;

          ws.send(
            JSON.stringify({
              type: 'room:joined',
              playerId,
              room: serializeRoom(room),
            })
          );

          // If 2 players are now in WAITING state, automatically start round 1
          if (room.players.size === 2 && room.status === 'WAITING') {
            startRoundForRoom(room);
          } else {
            broadcastRoom(room);
          }
          return;
        }

        if (type === 'room:start_next_round') {
          if (!currentRoomCode) return;
          const room = rooms.get(currentRoomCode);
          if (!room) return;
          if (msg.hintMode) {
            room.hintMode = msg.hintMode === 'DIRECT' ? 'DIRECT' : 'INDIRECT';
          }
          room.roundNumber += 1;
          startRoundForRoom(room);
          return;
        }

        if (type === 'game:submit_guess') {
          if (!currentRoomCode || !currentPlayerId) return;
          const room = rooms.get(currentRoomCode);
          if (!room || room.status !== 'RACING') return;

          const playerEntry = room.players.get(currentPlayerId);
          if (!playerEntry || playerEntry.info.solved || playerEntry.info.failed) return;

          const rawGuess: number[] = Array.isArray(msg.guess) ? msg.guess : [];
          if (rawGuess.length !== 4) return;
          const guess = rawGuess.map((c) => Math.max(0, Math.min(6, Number(c))) as ColorId);

          const feedback = evaluateGuess(room.secretCode, guess, room.hintMode);
          playerEntry.info.rowHistory.push(feedback);
          playerEntry.info.currentRow = playerEntry.info.rowHistory.length;

          const isSolved = feedback.every((f) => f === 'EXACT');
          const elapsed = room.startTimeMs ? Date.now() - room.startTimeMs : 0;

          if (isSolved) {
            playerEntry.info.solved = true;
            playerEntry.info.solveTimeMs = elapsed;
            room.status = 'FINISHED';
            room.winnerId = currentPlayerId;
          } else if (playerEntry.info.currentRow >= 10) {
            playerEntry.info.failed = true;
            // Check if all players have failed
            let allFailed = true;
            room.players.forEach((p) => {
              if (!p.info.failed && !p.info.solved) {
                allFailed = false;
              }
            });
            if (allFailed) {
              room.status = 'FINISHED';
              room.winnerId = 'TIE';
            }
          }

          // Send private guess evaluation to the submitting player
          ws.send(
            JSON.stringify({
              type: 'game:guess_result',
              rowIndex: playerEntry.info.currentRow - 1,
              guess,
              feedback,
              solved: isSolved,
              failed: playerEntry.info.failed,
              secretCode:
                room.status === 'FINISHED' || playerEntry.info.failed
                  ? room.secretCode
                  : undefined,
            })
          );

          // Broadcast updated room telemetry to both devices
          broadcastRoom(
            room,
            room.status === 'FINISHED' ? 'round:finished' : 'room:state'
          );
          return;
        }

        if (type === 'room:leave') {
          if (currentRoomCode && currentPlayerId) {
            const room = rooms.get(currentRoomCode);
            if (room) {
              room.players.delete(currentPlayerId);
              if (room.players.size === 0) {
                rooms.delete(currentRoomCode);
              } else {
                room.status = 'WAITING';
                broadcastRoom(room);
              }
            }
          }
          currentRoomCode = null;
          return;
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    });

    ws.on('close', () => {
      if (currentRoomCode && currentPlayerId) {
        const room = rooms.get(currentRoomCode);
        if (room) {
          const p = room.players.get(currentPlayerId);
          if (p) {
            p.info.connected = false;
          }
          let anyConnected = false;
          room.players.forEach((pl) => {
            if (pl.info.connected) anyConnected = true;
          });
          if (!anyConnected) {
            setTimeout(() => {
              const checkRoom = rooms.get(currentRoomCode!);
              if (checkRoom) {
                let stillConnected = false;
                checkRoom.players.forEach((pl) => {
                  if (pl.info.connected) stillConnected = true;
                });
                if (!stillConnected) {
                  rooms.delete(currentRoomCode!);
                }
              }
            }, 60_000);
          } else {
            broadcastRoom(room);
          }
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Super Decoder 3D server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
