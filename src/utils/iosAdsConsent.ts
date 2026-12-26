import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  MobileAds,
} from "react-native-google-mobile-ads";

const isIOS = Platform.OS === "ios";
const requiresConsent = isIOS && Constants.expoConfig?.extra?.iosTestAds === false;
let allowed = !isIOS;
let privacyRequired = false;
let changingPrivacy = false;
let started: Promise<boolean> | undefined;
let initialized: Promise<unknown> | undefined;
const listeners = new Set<() => void>();
function publish() { listeners.forEach(fn => fn()); }
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
async function initializeOnce() {
  initialized ??= MobileAds().initialize().catch(error => {
    initialized = undefined;
    throw error;
  });
  await initialized;
}

// Existing Android initialization path remains in admob.ts. iOS mounts banners
// only after SDK initialization, and real iOS builds must pass UMP consent first.
export async function canRequestPlatformAds(): Promise<boolean> {
  if (!isIOS) return true;
  if (changingPrivacy) return false;
  if (!started) {
    started = (async () => {
      try {
        if (requiresConsent) {
          const info = await AdsConsent.gatherConsent();
          privacyRequired = info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
          if (!info.canRequestAds) {
            publish();
            return false;
          }
        }
        await initializeOnce();
        allowed = true;
      } catch {
        allowed = false;
      }
      publish();
      return allowed;
    })();
  }
  await started;
  return allowed;
}

export function usePlatformAdsAllowed() {
  const ready = useSyncExternalStore(subscribe, () => allowed);
  useEffect(() => { void canRequestPlatformAds(); }, []);
  return ready;
}

export function useAdsPrivacyRequired() {
  const required = useSyncExternalStore(subscribe, () => privacyRequired);
  useEffect(() => { void canRequestPlatformAds(); }, []);
  return required;
}

export async function showAdsPrivacyOptions() {
  if (!requiresConsent || !privacyRequired || changingPrivacy) return false;
  changingPrivacy = true;
  allowed = false;
  publish();
  try {
    const info = await AdsConsent.showPrivacyOptionsForm();
    privacyRequired = info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
    if (info.canRequestAds) await initializeOnce();
    allowed = info.canRequestAds;
    return true;
  } catch {
    allowed = false;
    return false;
  } finally {
    changingPrivacy = false;
    started = Promise.resolve(allowed);
    publish();
  }
}
