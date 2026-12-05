import React, { useState } from 'react';
import { ArrowLeft, Check, Cloud, Coins, Lock } from 'lucide-react';
import { AVATAR_OPTIONS, FRAME_OPTIONS, TITLE_TAGS } from '../data/cosmetics';
import { PlayerProgress } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface ProfileViewProps {
  progress: PlayerProgress;
  isSignedIn: boolean;
  isSyncing: boolean;
  onUpdateProfile: (patch: Partial<PlayerProgress>) => void;
  onForceSync: () => void;
  onSignIn: () => void;
  onBack: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  progress,
  isSignedIn,
  isSyncing,
  onUpdateProfile,
  onForceSync,
  onSignIn,
  onBack,
}) => {
  const [nameDraft, setNameDraft] = useState(progress.displayName);
  const [savedFlag, setSavedFlag] = useState(false);

  const isUnlocked = (id: string, cost: number) =>
    cost === 0 || progress.unlockedCosmetics.includes(id);

  const handleEquipOrBuy = (
    id: string,
    cost: number,
    field: 'avatarId' | 'frameId' | 'titleTag'
  ) => {
    if (isUnlocked(id, cost)) {
      onUpdateProfile({ [field]: id });
      return;
    }
    if (progress.coins < cost) return;
    onUpdateProfile({
      coins: progress.coins - cost,
      unlockedCosmetics: [...progress.unlockedCosmetics, id],
      [field]: id,
    });
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameDraft.trim().slice(0, 40) || 'Player One';
    onUpdateProfile({ displayName: clean });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-lg bg-[#131C31] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Profile & Customization
              </h1>
              <div className="text-xs text-slate-400 font-mono-tabular">
                Wallet: {progress.coins} Coins · Hints: {progress.hintsRemaining}
              </div>
            </div>
          </div>

          {isSignedIn ? (
            <button
              onClick={onForceSync}
              className="px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2"
            >
              <Cloud className="w-4 h-4" />
              {isSyncing ? 'Syncing Cloud Save...' : 'Sync Cloud Save Now'}
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-950 text-xs font-bold"
            >
              Sign In to Enable Cloud Save
            </button>
          )}
        </div>

        {/* Identity Preview & Name Editor */}
        <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <PlayerAvatar
              avatarId={progress.avatarId}
              frameId={progress.frameId}
              size="xl"
            />
            <div>
              <div className="font-display text-2xl font-bold text-white">
                {progress.displayName}
              </div>
              <div className="text-sm text-amber-400 font-medium">{progress.titleTag}</div>
              <div className="text-xs text-slate-400 font-mono-tabular mt-1">
                {progress.easyCleared + progress.moderateCleared + progress.difficultCleared}/100 Levels · {progress.totalScore.toLocaleString()} pts
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={40}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Display name"
              className="px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
            >
              {savedFlag ? 'Saved' : 'Update'}
            </button>
          </form>
        </div>

        {/* Avatars */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-white">Select Emblem Avatar</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {AVATAR_OPTIONS.map((av) => {
              const unlocked = isUnlocked(av.id, av.cost);
              const equipped = progress.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  onClick={() => handleEquipOrBuy(av.id, av.cost, 'avatarId')}
                  className={`p-4 rounded-xl border flex flex-col items-center gap-3 transition-colors ${
                    equipped
                      ? 'bg-[#1A2744] border-amber-400'
                      : 'bg-[#131C31] border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <PlayerAvatar avatarId={av.id} frameId={progress.frameId} size="lg" />
                  <div className="text-center">
                    <div className="text-xs font-semibold text-white">{av.name}</div>
                    <div className="text-[11px] font-mono-tabular mt-1">
                      {equipped ? (
                        <span className="text-amber-400 flex items-center justify-center gap-1">
                          <Check className="w-3 h-3" /> Equipped
                        </span>
                      ) : unlocked ? (
                        <span className="text-slate-400">Owned</span>
                      ) : (
                        <span className="text-amber-300 flex items-center justify-center gap-1">
                          {progress.coins < av.cost && <Lock className="w-3 h-3" />}
                          <Coins className="w-3 h-3" /> {av.cost}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Frames & Title Tags */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">Avatar Rim Frames</h2>
            <div className="grid grid-cols-2 gap-3">
              {FRAME_OPTIONS.map((fr) => {
                const unlocked = isUnlocked(fr.id, fr.cost);
                const equipped = progress.frameId === fr.id;
                return (
                  <button
                    key={fr.id}
                    onClick={() => handleEquipOrBuy(fr.id, fr.cost, 'frameId')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      equipped
                        ? 'bg-[#1A2744] border-amber-400'
                        : 'bg-[#0B1120] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-sm font-semibold text-white">{fr.name}</div>
                    <div className="text-xs font-mono-tabular mt-1 text-slate-400">
                      {equipped ? 'Equipped' : unlocked ? 'Owned' : `${fr.cost} Coins`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#131C31] border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">Competitive Title Tags</h2>
            <div className="space-y-2.5">
              {TITLE_TAGS.map((tag) => {
                const unlocked = isUnlocked(tag.id, tag.cost);
                const equipped = progress.titleTag === tag.id;
                return (
                  <button
                    key={tag.id}
                    onClick={() => handleEquipOrBuy(tag.id, tag.cost, 'titleTag')}
                    className={`w-full px-4 py-3 rounded-xl border flex items-center justify-between transition-colors ${
                      equipped
                        ? 'bg-[#1A2744] border-amber-400'
                        : 'bg-[#0B1120] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-sm font-semibold text-white">{tag.label}</span>
                    <span className="text-xs font-mono-tabular text-slate-400">
                      {equipped ? 'Equipped' : unlocked ? 'Owned' : `${tag.cost} Coins`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
