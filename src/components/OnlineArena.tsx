import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Plus, Swords, Trophy, Users, Wifi, WifiOff } from 'lucide-react';
import {
  createDuelSocket,
  DuelRoomState,
  DuelServerEvent,
  LobbyRoomSummary,
} from '../services/multiplayerClient';
import { Difficulty, PlayerProgress } from '../types/game';
import { soundEngine } from '../utils/sound';
import { PlayerAvatar } from './PlayerAvatar';

interface OnlineArenaProps {
  progress: PlayerProgress;
  onDuelFinished: (won: boolean, tie: boolean, score: number) => void;
  onBack: () => void;
}

export const OnlineArena: React.FC<OnlineArenaProps> = ({
  progress,
  onDuelFinished,
  onBack,
}) => {
  const [connected, setConnected] = useState(false);
  const [lobbyRooms, setLobbyRooms] = useState<LobbyRoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<DuelRoomState | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('moderate');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; points: number } | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const socketRef = useRef<ReturnType<typeof createDuelSocket> | null>(null);
  const localPlayerIdRef = useRef<string>(
    progress.uid !== 'guest'
      ? progress.uid
      : `guest_${Math.random().toString(36).slice(2, 9)}`
  );

  useEffect(() => {
    const sock = createDuelSocket(
      (event: DuelServerEvent) => {
        if (event.type === 'lobby:update') {
          setLobbyRooms(event.rooms);
        } else if (event.type === 'room:state') {
          setActiveRoom(event.room);
          setErrorMsg(null);
        } else if (event.type === 'room:error') {
          setErrorMsg(event.message);
        } else if (event.type === 'match:started' || event.type === 'match:round') {
          setActiveRoom(event.room);
          setFeedback(null);
          setWinnerId(null);
          soundEngine.playTilePlace();
        } else if (event.type === 'match:feedback') {
          setFeedback({ correct: event.correct, points: event.points });
          if (event.correct) soundEngine.playValidSolve();
          else soundEngine.playErrorShake();
        } else if (event.type === 'match:finished' || event.type === 'match:opponent_left') {
          setActiveRoom(event.room);
          setWinnerId(event.winnerId);
          const me = event.room.players.find((p) => p.id === localPlayerIdRef.current);
          const tie = event.winnerId === null;
          const won = event.winnerId === localPlayerIdRef.current;
          onDuelFinished(won, tie, me?.score || 0);
        }
      },
      (isConn) => setConnected(isConn)
    );
    socketRef.current = sock;
    return () => {
      sock.send({ type: 'room:leave' });
      sock.close();
    };
  }, [onDuelFinished]);

  const handleCreateRoom = () => {
    socketRef.current?.send({
      type: 'room:create',
      difficulty,
      playerId: localPlayerIdRef.current,
      playerName: progress.displayName,
      avatarId: progress.avatarId,
    });
  };

  const handleJoinRoom = (codeToJoin: string) => {
    const clean = codeToJoin.trim();
    if (!clean) return;
    socketRef.current?.send({
      type: 'room:join',
      code: clean,
      playerId: localPlayerIdRef.current,
      playerName: progress.displayName,
      avatarId: progress.avatarId,
    });
  };

  const handleLeaveRoom = () => {
    socketRef.current?.send({ type: 'room:leave' });
    setActiveRoom(null);
    setFeedback(null);
    setWinnerId(null);
  };

  const handleSubmitAnswer = (ans: string) => {
    socketRef.current?.send({ type: 'match:submit', answer: ans });
  };

  const me = activeRoom?.players.find((p) => p.id === localPlayerIdRef.current);
  const opponent = activeRoom?.players.find((p) => p.id !== localPlayerIdRef.current);

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-800/80 mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                handleLeaveRoom();
                onBack();
              }}
              className="w-10 h-10 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Online Competitive Duel
              </h1>
              <div className="text-xs text-slate-400 font-mono-tabular">
                Rating: {progress.duelRating} · Wins: {progress.duelWins}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            {connected ? (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <Wifi className="w-4 h-4" /> Arena Live
              </span>
            ) : (
              <span className="text-rose-400 flex items-center gap-1.5">
                <WifiOff className="w-4 h-4" /> Reconnecting
              </span>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Lobby View */}
        {!activeRoom && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                <Swords className="w-4 h-4" />
                <span>Host a Live Match</span>
              </div>
              <p className="text-xs text-slate-400">
                Create a synchronized 5-round equation duel room and share the 4-digit code with a friend or open another browser tab to test live 1v1 combat.
              </p>

              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'moderate', 'difficult'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize border transition-colors ${
                      difficulty === d
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-[#0B1120] text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <button
                disabled={!connected}
                onClick={handleCreateRoom}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Duel Room
              </button>

              <div className="pt-4 border-t border-slate-800">
                <label className="block text-xs text-slate-400 mb-2">
                  Join by 4-Digit Room Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="e.g. 4829"
                    className="flex-1 px-3 py-2.5 rounded-lg bg-[#0B1120] border border-slate-700 font-mono-tabular text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    onClick={() => handleJoinRoom(joinCode)}
                    className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-white text-slate-950 font-semibold text-sm"
                  >
                    Join
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-sky-400 font-semibold text-sm">
                  <Users className="w-4 h-4" />
                  <span>Open Arena Rooms</span>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {lobbyRooms.length} waiting
                </span>
              </div>

              {lobbyRooms.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No open rooms right now. Create a room on the left to start a match.
                </div>
              ) : (
                <div className="space-y-3">
                  {lobbyRooms.map((rm) => (
                    <div
                      key={rm.code}
                      className="flex items-center justify-between bg-[#0B1120] border border-slate-800 rounded-xl p-4"
                    >
                      <div>
                        <div className="font-semibold text-sm text-white">{rm.hostName}</div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          Code {rm.code} · {rm.difficulty}
                        </div>
                      </div>
                      <button
                        onClick={() => handleJoinRoom(rm.code)}
                        className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
                      >
                        Duel Now
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Waiting Room */}
        {activeRoom && activeRoom.status === 'waiting' && (
          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-8 text-center max-w-md mx-auto space-y-5">
            <div className="text-xs text-amber-400 font-semibold">
              Waiting for Opponent · {activeRoom.difficulty.toUpperCase()}
            </div>
            <div className="font-mono-tabular text-5xl font-bold text-white tracking-widest">
              {activeRoom.code}
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(activeRoom.code).catch(() => {})}
              className="px-4 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-300 hover:text-white inline-flex items-center gap-2"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Room Code
            </button>
            <p className="text-xs text-slate-400">
              Share this code with another player (or open a second browser tab) to launch the 5-round live match immediately.
            </p>
            <button
              onClick={handleLeaveRoom}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200"
            >
              Cancel Room
            </button>
          </div>
        )}

        {/* Active Match */}
        {activeRoom && activeRoom.status === 'active' && activeRoom.question && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#131C31] border border-emerald-500/40 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <PlayerAvatar avatarId={me?.avatarId || 'astrolabe'} size="sm" />
                  <div>
                    <div className="text-sm font-semibold text-white">{me?.name} (You)</div>
                    <div className="text-xs text-slate-400">
                      {me?.solvedCurrentRound ? 'Answered' : 'Thinking...'}
                    </div>
                  </div>
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-emerald-400">
                  {me?.score ?? 0}
                </div>
              </div>

              <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <PlayerAvatar avatarId={opponent?.avatarId || 'prism'} size="sm" />
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {opponent?.name || 'Opponent'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {opponent?.solvedCurrentRound ? 'Answered' : 'Thinking...'}
                    </div>
                  </div>
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-sky-400">
                  {opponent?.score ?? 0}
                </div>
              </div>
            </div>

            <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-8 text-center">
              <div className="text-xs font-mono-tabular text-slate-400 mb-3">
                Round {activeRoom.currentRound + 1} / {activeRoom.totalRounds} · First solver earns +40 speed bonus
              </div>
              <div className="font-mono-tabular text-4xl font-bold text-white mb-4">
                {activeRoom.question.prompt}
              </div>
              {feedback && (
                <div
                  className={`text-sm font-semibold ${
                    feedback.correct ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {feedback.correct
                    ? `Correct! +${feedback.points} pts`
                    : 'Incorrect — waiting for round end'}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {activeRoom.question.options.map((opt) => (
                <button
                  key={opt}
                  disabled={Boolean(me?.solvedCurrentRound)}
                  onClick={() => handleSubmitAnswer(opt)}
                  className="min-h-[68px] rounded-xl bg-[#131C31] hover:bg-[#1D2A46] disabled:opacity-50 border border-slate-700 hover:border-amber-400 font-mono-tabular text-2xl font-bold text-white transition-colors"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Match Finished */}
        {activeRoom && activeRoom.status === 'finished' && (
          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-8 text-center max-w-lg mx-auto space-y-6">
            <div className="w-16 h-16 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold text-white">
                {winnerId === null
                  ? 'Draw Match'
                  : winnerId === localPlayerIdRef.current
                  ? 'Victory!'
                  : 'Match Complete'}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {winnerId === localPlayerIdRef.current
                  ? '+25 Competitive Rating & +30 Coins earned'
                  : winnerId === null
                  ? '+5 Rating & +10 Coins earned'
                  : 'Good effort — refine your speed and rematch!'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-[#0B1120] border border-slate-800 rounded-xl p-4 font-mono-tabular">
              <div>
                <div className="text-xs text-slate-400">{me?.name}</div>
                <div className="text-2xl font-bold text-emerald-400">{me?.score ?? 0}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{opponent?.name || 'Opponent'}</div>
                <div className="text-2xl font-bold text-sky-400">{opponent?.score ?? 0}</div>
              </div>
            </div>

            <button
              onClick={handleLeaveRoom}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
            >
              Return to Arena Lobby
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
