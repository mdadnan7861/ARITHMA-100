import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type Difficulty = 'easy' | 'moderate' | 'difficult';

interface DuelRound {
  roundIndex: number;
  prompt: string;
  options: string[];
  correctAnswer: string;
}

interface PlayerConn {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  solvedCurrentRound: boolean;
  ws: WebSocket;
}

interface DuelRoom {
  code: string;
  difficulty: Difficulty;
  status: 'waiting' | 'active' | 'finished';
  players: PlayerConn[];
  rounds: DuelRound[];
  currentRound: number;
  roundStartedAt: number;
  roundTimer: ReturnType<typeof setTimeout> | null;
}

const rooms = new Map<string, DuelRoom>();
const clientToRoom = new Map<WebSocket, string>();

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateServerDuelDeck(difficulty: Difficulty, totalRounds = 5): DuelRound[] {
  const deck: DuelRound[] = [];
  for (let i = 0; i < totalRounds; i++) {
    let prompt = '';
    let ans = 0;

    if (difficulty === 'easy') {
      const a = randInt(5, 24);
      const b = randInt(3, 18);
      const c = randInt(2, 10);
      if (i % 2 === 0) {
        ans = a + b;
        prompt = `${a} + ${b} = ?`;
      } else {
        ans = a + b - c;
        prompt = `${a} + ${b} - ${c} = ?`;
      }
    } else if (difficulty === 'moderate') {
      const a = randInt(3, 11);
      const b = randInt(2, 9);
      const c = randInt(2, 15);
      if (i % 2 === 0) {
        ans = a * b + c;
        prompt = `${a} × ${b} + ${c} = ?`;
      } else {
        const div = randInt(2, 8);
        const q = randInt(4, 14);
        ans = q + c;
        prompt = `${div * q} ÷ ${div} + ${c} = ?`;
      }
    } else {
      const a = randInt(3, 12);
      const b = randInt(2, 9);
      const c = randInt(2, 7);
      const d = randInt(1, 14);
      if (i % 2 === 0) {
        ans = (a + b) * c - d;
        prompt = `(${a} + ${b}) × ${c} - ${d} = ?`;
      } else {
        const div = randInt(2, 7);
        const q = randInt(3, 10);
        ans = q * c + d;
        prompt = `${div * q} ÷ ${div} × ${c} + ${d} = ?`;
      }
    }

    const choices = new Set<number>([ans]);
    const deltas = [-8, -5, -3, -2, -1, 1, 2, 3, 5, 7, 10];
    let guard = 0;
    while (choices.size < 4 && guard < 30) {
      guard++;
      const cand = ans + deltas[randInt(0, deltas.length - 1)];
      if (cand >= 0 || ans < 0) choices.add(cand);
    }
    while (choices.size < 4) choices.add(ans + choices.size + 1);

    deck.push({
      roundIndex: i,
      prompt,
      options: shuffle(Array.from(choices).map(String)),
      correctAnswer: String(ans),
    });
  }
  return deck;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: DuelRoom, payload: unknown) {
  for (const p of room.players) {
    sendJson(p.ws, payload);
  }
}

function getLobbySnapshot() {
  const open: { code: string; difficulty: Difficulty; hostName: string; playersCount: number }[] = [];
  for (const room of rooms.values()) {
    if (room.status === 'waiting' && room.players.length > 0 && room.players.length < 2) {
      open.push({
        code: room.code,
        difficulty: room.difficulty,
        hostName: room.players[0].name,
        playersCount: room.players.length,
      });
    }
  }
  return open;
}

function broadcastLobbyAll(wss: WebSocketServer) {
  const payload = { type: 'lobby:update', rooms: getLobbySnapshot() };
  for (const client of wss.clients) {
    if (!clientToRoom.has(client)) {
      sendJson(client, payload);
    }
  }
}

function serializeRoomState(room: DuelRoom) {
  const current = room.rounds[room.currentRound];
  return {
    code: room.code,
    difficulty: room.difficulty,
    status: room.status,
    currentRound: room.currentRound,
    totalRounds: room.rounds.length,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      score: p.score,
      solvedCurrentRound: p.solvedCurrentRound,
    })),
    question:
      room.status === 'active' && current
        ? {
            roundIndex: current.roundIndex,
            prompt: current.prompt,
            options: current.options,
          }
        : null,
  };
}

function advanceRound(room: DuelRoom, wss: WebSocketServer) {
  if (room.roundTimer) {
    clearTimeout(room.roundTimer);
    room.roundTimer = null;
  }

  if (room.currentRound + 1 >= room.rounds.length) {
    room.status = 'finished';
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const isTie = sorted.length >= 2 && sorted[0].score === sorted[1].score;
    broadcastRoom(room, {
      type: 'match:finished',
      winnerId: isTie ? null : sorted[0]?.id || null,
      room: serializeRoomState(room),
    });
    return;
  }

  room.currentRound += 1;
  room.roundStartedAt = Date.now();
  for (const p of room.players) {
    p.solvedCurrentRound = false;
  }

  broadcastRoom(room, {
    type: 'match:round',
    room: serializeRoomState(room),
  });

  room.roundTimer = setTimeout(() => {
    if (room.status === 'active') {
      advanceRound(room, wss);
    }
  }, 15000);
}

function startMatch(room: DuelRoom, wss: WebSocketServer) {
  room.status = 'active';
  room.rounds = generateServerDuelDeck(room.difficulty, 5);
  room.currentRound = 0;
  room.roundStartedAt = Date.now();
  for (const p of room.players) {
    p.score = 0;
    p.solvedCurrentRound = false;
  }

  broadcastRoom(room, {
    type: 'match:started',
    room: serializeRoomState(room),
  });

  room.roundTimer = setTimeout(() => {
    if (room.status === 'active') {
      advanceRound(room, wss);
    }
  }, 15000);
  broadcastLobbyAll(wss);
}

function leaveCurrentRoom(ws: WebSocket, wss: WebSocketServer) {
  const code = clientToRoom.get(ws);
  if (!code) return;
  clientToRoom.delete(ws);

  const room = rooms.get(code);
  if (!room) return;

  room.players = room.players.filter((p) => p.ws !== ws);
  if (room.players.length === 0) {
    if (room.roundTimer) clearTimeout(room.roundTimer);
    rooms.delete(code);
  } else {
    if (room.status === 'active') {
      if (room.roundTimer) clearTimeout(room.roundTimer);
      room.status = 'finished';
      broadcastRoom(room, {
        type: 'match:opponent_left',
        winnerId: room.players[0].id,
        room: serializeRoomState(room),
      });
    } else {
      broadcastRoom(room, {
        type: 'room:state',
        room: serializeRoomState(room),
      });
    }
  }
  broadcastLobbyAll(wss);
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    sendJson(ws, { type: 'lobby:update', rooms: getLobbySnapshot() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'lobby:list') {
        sendJson(ws, { type: 'lobby:update', rooms: getLobbySnapshot() });
        return;
      }

      if (type === 'room:create') {
        leaveCurrentRoom(ws, wss);
        const diffRaw = String(msg.difficulty || 'moderate');
        const difficulty: Difficulty =
          diffRaw === 'easy' || diffRaw === 'difficult' ? diffRaw : 'moderate';
        const playerId = String(msg.playerId || `p_${Date.now()}`).slice(0, 64);
        const playerName = String(msg.playerName || 'Challenger').slice(0, 32);
        const avatarId = String(msg.avatarId || 'astrolabe').slice(0, 32);

        let code = String(randInt(1000, 9999));
        while (rooms.has(code)) {
          code = String(randInt(1000, 9999));
        }

        const room: DuelRoom = {
          code,
          difficulty,
          status: 'waiting',
          players: [
            {
              id: playerId,
              name: playerName,
              avatarId,
              score: 0,
              solvedCurrentRound: false,
              ws,
            },
          ],
          rounds: [],
          currentRound: 0,
          roundStartedAt: 0,
          roundTimer: null,
        };

        rooms.set(code, room);
        clientToRoom.set(ws, code);
        sendJson(ws, { type: 'room:state', room: serializeRoomState(room) });
        broadcastLobbyAll(wss);
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').trim();
        const room = rooms.get(code);
        if (!room || room.status !== 'waiting' || room.players.length >= 2) {
          sendJson(ws, {
            type: 'room:error',
            message: 'Room is unavailable or already full.',
          });
          return;
        }

        leaveCurrentRoom(ws, wss);
        const playerId = String(msg.playerId || `p_${Date.now()}`).slice(0, 64);
        const playerName = String(msg.playerName || 'Challenger').slice(0, 32);
        const avatarId = String(msg.avatarId || 'prism').slice(0, 32);

        if (room.players.some((p) => p.id === playerId)) {
          sendJson(ws, {
            type: 'room:error',
            message: 'You are already seated in this room.',
          });
          return;
        }

        room.players.push({
          id: playerId,
          name: playerName,
          avatarId,
          score: 0,
          solvedCurrentRound: false,
          ws,
        });
        clientToRoom.set(ws, code);
        broadcastRoom(room, { type: 'room:state', room: serializeRoomState(room) });
        startMatch(room, wss);
        return;
      }

      if (type === 'room:leave') {
        leaveCurrentRoom(ws, wss);
        return;
      }

      if (type === 'match:submit') {
        const code = clientToRoom.get(ws);
        if (!code) return;
        const room = rooms.get(code);
        if (!room || room.status !== 'active') return;

        const player = room.players.find((p) => p.ws === ws);
        if (!player || player.solvedCurrentRound) return;

        const round = room.rounds[room.currentRound];
        if (!round) return;

        const answer = String(msg.answer ?? '');
        const isCorrect = answer === round.correctAnswer;

        if (isCorrect) {
          player.solvedCurrentRound = true;
          const elapsedSec = Math.max(0, (Date.now() - room.roundStartedAt) / 1000);
          const speedBonus = Math.max(20, Math.round((15 - elapsedSec) * 10));
          const isFirst = room.players.filter((p) => p.solvedCurrentRound).length === 1;
          const points = 120 + speedBonus + (isFirst ? 40 : 0);
          player.score += points;

          sendJson(ws, {
            type: 'match:feedback',
            correct: true,
            points,
          });
        } else {
          player.solvedCurrentRound = true;
          sendJson(ws, {
            type: 'match:feedback',
            correct: false,
            points: 0,
            correctAnswer: round.correctAnswer,
          });
        }

        broadcastRoom(room, {
          type: 'room:state',
          room: serializeRoomState(room),
        });

        if (room.players.every((p) => p.solvedCurrentRound)) {
          advanceRound(room, wss);
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws, wss);
    });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Arithma 100 server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
