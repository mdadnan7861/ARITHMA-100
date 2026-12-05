export interface AdImpressionStats {
  bannerImpressions: number;
  interstitialImpressions: number;
  rewardedImpressions: number;
  estimatedRevenueUsd: number;
}

const STATS_KEY = 'arithma_admob_stats_v1';

export function loadAdStats(): AdImpressionStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      return {
        bannerImpressions: 0,
        interstitialImpressions: 0,
        rewardedImpressions: 0,
        estimatedRevenueUsd: 0,
      };
    }
    return JSON.parse(raw) as AdImpressionStats;
  } catch {
    return {
      bannerImpressions: 0,
      interstitialImpressions: 0,
      rewardedImpressions: 0,
      estimatedRevenueUsd: 0,
    };
  }
}

export function recordAdImpression(type: 'banner' | 'interstitial' | 'rewarded'): AdImpressionStats {
  const current = loadAdStats();
  // Representative AdMob eCPM estimates: Banner $0.80, Interstitial $6.50, Rewarded $14.20 per 1,000 impressions
  const ecpmDelta =
    type === 'banner' ? 0.0008 : type === 'interstitial' ? 0.0065 : 0.0142;

  const updated: AdImpressionStats = {
    bannerImpressions: current.bannerImpressions + (type === 'banner' ? 1 : 0),
    interstitialImpressions:
      current.interstitialImpressions + (type === 'interstitial' ? 1 : 0),
    rewardedImpressions: current.rewardedImpressions + (type === 'rewarded' ? 1 : 0),
    estimatedRevenueUsd: Number((current.estimatedRevenueUsd + ecpmDelta).toFixed(4)),
  };

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function generateAdMobIntegrationSnippet(config: {
  publisherId: string;
  bannerUnitId: string;
  interstitialUnitId: string;
  rewardedUnitId: string;
}): string {
  return `// AdMob Production Configuration for Arithma 100
// Install: npm install @capacitor-community/admob
import { AdMob, BannerAdSize, BannerAdPosition } from '@capacitor-community/admob';

export const ADMOB_UNITS = {
  appId: '${config.publisherId}',
  banner: '${config.bannerUnitId}',
  interstitial: '${config.interstitialUnitId}',
  rewarded: '${config.rewardedUnitId}',
};

export async function initializeAdMob() {
  await AdMob.initialize({ initializeForTesting: false });
}

export async function showBottomBanner() {
  await AdMob.showBanner({
    adId: ADMOB_UNITS.banner,
    adSize: BannerAdSize.ADAPTIVE_BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    margin: 0,
  });
}

export async function showRewardedHintAd(): Promise<boolean> {
  await AdMob.prepareRewardVideoAd({ adId: ADMOB_UNITS.rewarded });
  const reward = await AdMob.showRewardVideoAd();
  return Boolean(reward && reward.amount > 0);
}`;
}
