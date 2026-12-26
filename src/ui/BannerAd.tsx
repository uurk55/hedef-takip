// src/ui/BannerAd.tsx
// Banner reklam component'i

import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import {
  BannerAd as GoogleBannerAd,
  BannerAdSize,
} from "react-native-google-mobile-ads";
import { BANNER_AD_UNIT_ID } from "../utils/admob";
import { usePlatformAdsAllowed } from "../utils/iosAdsConsent";

interface BannerAdProps {
  style?: object;
}

export function BannerAd({ style }: BannerAdProps) {
  const allowed = usePlatformAdsAllowed();
  const [adLoaded, setAdLoaded] = useState(false);
  const [adError, setAdError] = useState(false);

  if (!allowed || !BANNER_AD_UNIT_ID || adError) {
    return null; // Hata varsa hiçbir şey gösterme
  }

  return (
    <View style={[s.container, style, !adLoaded && s.hidden]}>
      <GoogleBannerAd
        unitId={BANNER_AD_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
        }}
        onAdLoaded={() => {
          console.log("Banner reklam yüklendi");
          setAdLoaded(true);
        }}
        onAdFailedToLoad={(error) => {
          console.log("Banner reklam hatası:", error);
          setAdError(true);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: "transparent",
  },
  hidden: {
    height: 0,
    overflow: "hidden",
  },
});
