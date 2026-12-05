import React, { useEffect, useState } from 'react';
import { Check, Coins, Copy, DollarSign, Play, ShieldCheck, Sparkles, Tv, X } from 'lucide-react';
import { PlayerProgress } from '../types/game';
import {
  AdImpressionStats,
  generateAdMobIntegrationSnippet,
  loadAdStats,
  recordAdImpression,
} from '../services/adMobService';

interface AdMobBannerProps {
  adsRemoved: boolean;
  unitId: string;
  onWatchRewarded: () => void;
  onOpenStudio: () => void;
}

export const AdMobAdaptiveBanner: React.FC<AdMobBannerProps> = ({
  adsRemoved,
  unitId,
  onWatchRewarded,
  onOpenStudio,
}) => {
  useEffect(() => {
    if (!adsRemoved) {
      recordAdImpression('banner');
    }
  }, [adsRemoved]);

  if (adsRemoved) return null;

  return (
    <div className="w-full bg-[#11192C] border-t border-slate-800/90 px-4 py-2 flex items-center justify-between gap-4 text-xs">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-mono-tabular text-[11px] text-amber-400 font-semibold shrink-0">
          AD
        </span>
        <span className="text-slate-300 truncate">
          AdMob Adaptive Banner · Unit <span className="font-mono-tabular text-slate-400">{unitId.slice(-10)}</span>
        </span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onWatchRewarded}
          className="px-3 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-medium transition-colors whitespace-nowrap"
        >
          Watch Ad (+35 Coins)
        </button>
        <button
          onClick={onOpenStudio}
          className="text-slate-400 hover:text-slate-200 underline underline-offset-4 whitespace-nowrap"
        >
          AdMob Setup
        </button>
      </div>
    </div>
  );
};

interface RewardedAdModalProps {
  isOpen: boolean;
  unitId: string;
  rewardLabel: string;
  onComplete: () => void;
  onCancel: () => void;
}

export const AdMobRewardedModal: React.FC<RewardedAdModalProps> = ({
  isOpen,
  unitId,
  rewardLabel,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    if (!isOpen) {
      setSecondsLeft(5);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const canClaim = secondsLeft === 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#131C31] border border-slate-700/80 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
            <Tv className="w-4 h-4" />
            <span>AdMob Rewarded Placement</span>
          </div>
          {canClaim ? (
            <button
              onClick={() => {
                recordAdImpression('rewarded');
                onComplete();
              }}
              className="text-slate-300 hover:text-white p-1"
              aria-label="Close and claim reward"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <span className="font-mono-tabular text-xs text-slate-400">
              Reward in {secondsLeft}s
            </span>
          )}
        </div>

        <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-6 text-center mb-5">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto mb-3">
            <Play className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-white mb-1">
            Sponsored Puzzle Break
          </p>
          <p className="text-xs text-slate-400 mb-3">
            Reward: <span className="text-emerald-400 font-medium">{rewardLabel}</span>
          </p>
          <p className="font-mono-tabular text-[11px] text-slate-500">
            Unit ID: {unitId}
          </p>
          <div className="mt-4 w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-500"
              style={{ width: `${((5 - secondsLeft) / 5) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          {!canClaim && (
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition-colors"
            >
              Skip (No Reward)
            </button>
          )}
          <button
            disabled={!canClaim}
            onClick={() => {
              recordAdImpression('rewarded');
              onComplete();
            }}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              canClaim
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {canClaim ? 'Claim Reward' : `Wait ${secondsLeft}s`}
          </button>
        </div>
      </div>
    </div>
  );
};

interface InterstitialAdModalProps {
  isOpen: boolean;
  unitId: string;
  onClose: () => void;
}

export const AdMobInterstitialModal: React.FC<InterstitialAdModalProps> = ({
  isOpen,
  unitId,
  onClose,
}) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(3);
      return;
    }
    recordAdImpression('interstitial');
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#131C31] border border-slate-700 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-medium text-slate-400">
            AdMob Interstitial · Level Milestone
          </span>
          <button
            disabled={countdown > 0}
            onClick={onClose}
            className={`px-3 py-1 rounded text-xs font-semibold ${
              countdown > 0
                ? 'bg-slate-800 text-slate-500'
                : 'bg-slate-100 text-slate-900 hover:bg-white'
            }`}
          >
            {countdown > 0 ? `Continue in ${countdown}s` : 'Continue'}
          </button>
        </div>
        <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-8 text-center">
          <p className="font-display text-lg font-bold text-white mb-2">
            Unlock Ad-Free Precision
          </p>
          <p className="text-sm text-slate-400 mb-4">
            Spend 350 earned Coins in the Monetization Hub to remove interstitial and banner placements permanently.
          </p>
          <p className="font-mono-tabular text-[11px] text-slate-500">
            Placement: {unitId}
          </p>
        </div>
      </div>
    </div>
  );
};

interface MonetizationConsoleProps {
  progress: PlayerProgress;
  onUpdateAdConfig: (cfg: PlayerProgress['adMobConfig']) => void;
  onWatchRewarded: () => void;
  onPurchaseAdFree: () => void;
  onBuyHints: () => void;
  onBack: () => void;
}

export const MonetizationConsole: React.FC<MonetizationConsoleProps> = ({
  progress,
  onUpdateAdConfig,
  onWatchRewarded,
  onPurchaseAdFree,
  onBuyHints,
  onBack,
}) => {
  const [cfg, setCfg] = useState(progress.adMobConfig);
  const [stats, setStats] = useState<AdImpressionStats>(() => loadAdStats());
  const [savedNotice, setSavedNotice] = useState(false);
  const [copied, setCopied] = useState(false);

  const snippet = generateAdMobIntegrationSnippet(cfg);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAdConfig(cfg);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopySnippet = () => {
    navigator.clipboard.writeText(snippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    setStats(loadAdStats());
  }, [progress.adRewardsClaimed]);

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 px-6 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-800/80 mb-8">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              AdMob Monetization & Store
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Configure Google AdMob unit IDs, inspect impression eCPM projections, and manage in-game coin rewards.
            </p>
          </div>
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            Back to Menu
          </button>
        </div>

        {/* Revenue & Impression Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 mb-1">Banner Impressions</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">
              {stats.bannerImpressions}
            </div>
            <div className="text-xs text-slate-500 mt-1">Est. $0.80 eCPM</div>
          </div>
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 mb-1">Interstitial Views</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">
              {stats.interstitialImpressions}
            </div>
            <div className="text-xs text-slate-500 mt-1">Est. $6.50 eCPM</div>
          </div>
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 mb-1">Rewarded Completions</div>
            <div className="font-mono-tabular text-2xl font-bold text-amber-400">
              {stats.rewardedImpressions}
            </div>
            <div className="text-xs text-slate-500 mt-1">Est. $14.20 eCPM</div>
          </div>
          <div className="bg-[#131C31] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400 mb-1">Projected Session Revenue</div>
            <div className="font-mono-tabular text-2xl font-bold text-emerald-400 flex items-center gap-1">
              <DollarSign className="w-5 h-5" />
              {stats.estimatedRevenueUsd.toFixed(4)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Player Balance: {progress.coins} Coins</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Player Monetization Actions */}
          <div className="space-y-6">
            <div className="bg-[#131C31] border border-slate-800 rounded-xl p-6">
              <h2 className="font-display text-lg font-bold text-white mb-4">
                Rewarded Ads & Coin Exchange
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div>
                    <div className="font-semibold text-white">Watch Rewarded Video Ad</div>
                    <div className="text-xs text-slate-400">
                      Highest eCPM placement · Grants +35 Coins & +1 Hint
                    </div>
                  </div>
                  <button
                    onClick={onWatchRewarded}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <Play className="w-4 h-4" />
                    Watch Ad
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div>
                    <div className="font-semibold text-white">Hint Bundle (+5 Hints)</div>
                    <div className="text-xs text-slate-400">
                      Current stock: {progress.hintsRemaining} hints
                    </div>
                  </div>
                  <button
                    disabled={progress.coins < 60}
                    onClick={onBuyHints}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 shrink-0 ${
                      progress.coins >= 60
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    60 Coins
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-white flex items-center gap-2">
                      Ad-Free Pro Pass
                      {progress.adsRemoved && (
                        <span className="text-xs text-emerald-400 font-medium">· Active</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      Disables banner & interstitial ads across all devices
                    </div>
                  </div>
                  <button
                    disabled={progress.adsRemoved || progress.coins < 350}
                    onClick={onPurchaseAdFree}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 shrink-0 ${
                      progress.adsRemoved
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : progress.coins >= 350
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {progress.adsRemoved ? (
                      <>
                        <ShieldCheck className="w-4 h-4" /> Unlocked
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> 350 Coins
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Exportable AdMob Integration Code */}
            <div className="bg-[#131C31] border border-slate-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-bold text-white">
                  Capacitor / Mobile AdMob Bridge
                </h3>
                <button
                  onClick={handleCopySnippet}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <pre className="bg-[#0B1120] border border-slate-800 rounded-lg p-3 text-[11px] font-mono-tabular text-slate-300 overflow-x-auto max-h-56">
                {snippet}
              </pre>
            </div>
          </div>

          {/* Right: Live AdMob Unit Configuration */}
          <form onSubmit={handleSave} className="bg-[#131C31] border border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              AdMob Publisher Unit IDs
            </h2>
            <p className="text-xs text-slate-400">
              Pre-populated with Google AdMob official test IDs. Replace with your production AdMob App & Unit IDs before publishing to Google Play or App Store.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                AdMob App / Publisher ID
              </label>
              <input
                type="text"
                value={cfg.publisherId}
                onChange={(e) => setCfg({ ...cfg, publisherId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Adaptive Banner Unit ID
              </label>
              <input
                type="text"
                value={cfg.bannerUnitId}
                onChange={(e) => setCfg({ ...cfg, bannerUnitId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Interstitial Ad Unit ID
              </label>
              <input
                type="text"
                value={cfg.interstitialUnitId}
                onChange={(e) => setCfg({ ...cfg, interstitialUnitId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Rewarded Video Ad Unit ID
              </label>
              <input
                type="text"
                value={cfg.rewardedUnitId}
                onChange={(e) => setCfg({ ...cfg, rewardedUnitId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-sm font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-emerald-400">
                {savedNotice ? 'Configuration saved' : ''}
              </span>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
              >
                Save AdMob Units
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
