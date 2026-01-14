// src/utils/admob.ts
// AdMob reklam yönetimi

import {
  RewardedAd,
  RewardedAdEventType,
  AdEventType,
  TestIds,
  MobileAds,
} from 'react-native-google-mobile-ads';

// Reklam ID'leri
const AD_IDS = {
  // Production ID'leri
  BANNER: 'ca-app-pub-4029517329896897/3079310008',
  REWARDED: 'ca-app-pub-4029517329896897/8642611961',
  
  // Test ID'leri (geliştirme için)
  BANNER_TEST: TestIds.BANNER,
  REWARDED_TEST: TestIds.REWARDED,
};

// Geliştirme modunda test ID'lerini kullan
const IS_DEV = __DEV__;

export const BANNER_AD_UNIT_ID = IS_DEV ? AD_IDS.BANNER_TEST : AD_IDS.BANNER;
export const REWARDED_AD_UNIT_ID = IS_DEV ? AD_IDS.REWARDED_TEST : AD_IDS.REWARDED;

// Ödüllü reklam instance'ı
let rewardedAd: RewardedAd | null = null;
let isRewardedAdLoaded = false;
let rewardedAdLoadError: string | null = null;

// Ödüllü reklamı yükle
export function loadRewardedAd(): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      rewardedAd = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID, {
        requestNonPersonalizedAdsOnly: true,
      });

      const unsubscribeLoaded = rewardedAd.addAdEventListener(
        RewardedAdEventType.LOADED,
        () => {
          isRewardedAdLoaded = true;
          rewardedAdLoadError = null;
          console.log('Ödüllü reklam yüklendi');
          resolve();
        }
      );

      const unsubscribeError = rewardedAd.addAdEventListener(
        AdEventType.ERROR,
        (error) => {
          isRewardedAdLoaded = false;
          rewardedAdLoadError = error.message;
          console.log('Ödüllü reklam yükleme hatası:', error.message);
          reject(error);
        }
      );

      rewardedAd.load();

      // Cleanup için timeout
      setTimeout(() => {
        if (!isRewardedAdLoaded) {
          unsubscribeLoaded();
          unsubscribeError();
          reject(new Error('Reklam yükleme zaman aşımı'));
        }
      }, 30000);
    } catch (error) {
      reject(error);
    }
  });
}

// Ödüllü reklamı göster
export function showRewardedAd(): Promise<boolean> {
  return new Promise((resolve, reject) => {
    if (!rewardedAd || !isRewardedAdLoaded) {
      reject(new Error('Reklam henüz yüklenmedi'));
      return;
    }

    let rewarded = false;

    const unsubscribeEarned = rewardedAd.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      (reward) => {
        console.log('Ödül kazanıldı:', reward);
        rewarded = true;
      }
    );

    const unsubscribeClosed = rewardedAd.addAdEventListener(
      AdEventType.CLOSED,
      () => {
        unsubscribeEarned();
        unsubscribeClosed();
        isRewardedAdLoaded = false;
        
        // Yeni reklam yükle
        loadRewardedAd().catch(console.log);
        
        resolve(rewarded);
      }
    );

    rewardedAd.show().catch((error) => {
      unsubscribeEarned();
      unsubscribeClosed();
      reject(error);
    });
  });
}

// Ödüllü reklam durumu
export function isRewardedAdReady(): boolean {
  return isRewardedAdLoaded;
}

export function getRewardedAdError(): string | null {
  return rewardedAdLoadError;
}

// Uygulama başlangıcında reklamları yükle
export async function initializeAds(): Promise<void> {
  try {
    // MobileAds SDK'yı başlat
    await MobileAds().initialize();
    console.log('AdMob SDK başlatıldı');
    
    // Ödüllü reklamı yükle
    await loadRewardedAd();
    console.log('AdMob başlatıldı');
  } catch (error) {
    console.log('AdMob başlatma hatası:', error);
  }
}
