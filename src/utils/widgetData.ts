// src/utils/widgetData.ts
// Widget için veri hazırlama ve paylaşma
import AsyncStorage from "@react-native-async-storage/async-storage";

const WIDGET_DATA_KEY = "@widget_focus_goal";

export interface WidgetData {
  title: string;
  progressPct: number;
  category: string;
  streak: number;
  lastUpdated: string;
}

// Widget verisini kaydet (odak hedef değiştiğinde çağrılır)
export async function updateWidgetData(data: WidgetData | null): Promise<void> {
  try {
    if (data) {
      await AsyncStorage.setItem(WIDGET_DATA_KEY, JSON.stringify(data));
      console.log("Widget verisi güncellendi:", data.title);
    } else {
      await AsyncStorage.removeItem(WIDGET_DATA_KEY);
      console.log("Widget verisi temizlendi");
    }
    
    // Native widget'ı güncelle (EAS Build ile çalışır)
    // Bu kısım expo-widgets veya react-native-android-widget ile entegre edilecek
    // await updateNativeWidget(data);
    
  } catch (error) {
    console.log("Widget verisi kaydetme hatası:", error);
  }
}

// Widget verisini oku
export async function getWidgetData(): Promise<WidgetData | null> {
  try {
    const data = await AsyncStorage.getItem(WIDGET_DATA_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.log("Widget verisi okuma hatası:", error);
    return null;
  }
}

// Widget için veri formatla
export function formatWidgetData(goal: {
  title: string;
  progressPct: number;
  category: string;
  streak: number;
}): WidgetData {
  return {
    title: goal.title,
    progressPct: goal.progressPct,
    category: goal.category,
    streak: goal.streak,
    lastUpdated: new Date().toISOString(),
  };
}

/*
Widget Entegrasyonu Notları:
============================

1. Android Widget için:
   - react-native-android-widget veya expo-widgets kullanılabilir
   - EAS Build gerektirir (Expo Go'da çalışmaz)
   - android/app/src/main/res/xml/widget_info.xml oluşturulmalı
   - android/app/src/main/java/.../WidgetProvider.kt yazılmalı

2. iOS Widget için:
   - WidgetKit extension gerektirir
   - App Groups ile veri paylaşımı yapılmalı
   - SwiftUI ile widget UI yazılmalı

3. Veri Senkronizasyonu:
   - AsyncStorage'daki veri widget tarafından okunabilir
   - App Groups (iOS) veya SharedPreferences (Android) kullanılmalı
   - Background fetch ile periyodik güncelleme yapılabilir

4. Kurulum Adımları:
   a) npm install react-native-android-widget
   b) npx expo prebuild
   c) Native widget kodlarını ekle
   d) eas build --platform android
*/
