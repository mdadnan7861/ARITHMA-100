import { Difficulty } from '../types/game';

export interface LobbyRoomSummary {
  code: string;
  difficulty: Difficulty;
  hostName: string;
  playersCount: number;
}

export interface DuelPlayerState {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  solvedCurrentRound: boolean;
}

export interface DuelRoomState {
  code: string;
  difficulty: Difficulty;
  status: 'waiting' | 'active' | 'finished';
  currentRound: number;
  totalRounds: number;
  players: DuelPlayerState[];
  question: {
    roundIndex: number;
    prompt: string;
    options: string[];
  } | null;
}

export type DuelServerEvent =
  | { type: 'lobby:update'; rooms: LobbyRoomSummary[] }
  | { type: 'room:state'; room: DuelRoomState }
  | { type: 'room:error'; message: string }
  | { type: 'match:started'; room: DuelRoomState }
  | { type: 'match:round'; room: DuelRoomState }
  | { type: 'match:feedback'; correct: boolean; points: number; correctAnswer?: string }
  | { type: 'match:finished'; winnerId: string | null; room: DuelRoomState }
  | { type: 'match:opponent_left'; winnerId: string | null; room: DuelRoomState };

export function createDuelSocket(
  onEvent: (event: DuelServerEvent) => void,
  onStatusChange: (connected: boolean) => void
) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${protocol}//${window.location.host}/ws`;
  const ws = new WebSocket(url);

  ws.addEventListener('open', () => onStatusChange(true));
  ws.addEventListener('close', () => onStatusChange(false));
  ws.addEventListener('error', () => onStatusChange(false));
  ws.addEventListener('message', (ev) => {
    try {
      const data = JSON.parse(String(ev.data)) as DuelServerEvent;
      onEvent(data);
    } catch {
      // ignore malformed messages
    }
  });

  return {
    send(payload: Record<string, unknown>) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    },
    close() {
      ws.close();
    },
  };
}
