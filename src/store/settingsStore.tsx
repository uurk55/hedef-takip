// src/store/settingsStore.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import {
  registerForPushNotificationsAsync,
  scheduleDailyReminder,
  scheduleMotivationQuote,
  cancelAllNotifications,
  sendTestNotification,
} from "../utils/notifications";

// Web browser oturumunu tamamla
WebBrowser.maybeCompleteAuthSession();

interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl?: string;
}

interface Settings {
  dailyReminders: boolean;
  motivationQuotes: boolean;
  notificationToken: string | null;
}

interface SettingsContextType {
  user: UserProfile | null;
  isLoading: boolean;
  settings: Settings;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateSettings: (key: keyof Settings, value: boolean | string | null) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const SETTINGS_KEY = "@hedef_takip_settings";
const USER_KEY = "@hedef_takip_user";

const defaultSettings: Settings = {
  dailyReminders: false,
  motivationQuotes: false,
  notificationToken: null,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  // Google Auth yapılandırması - Expo AuthSession proxy kullan
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: "1034476340752-6aeo7hl7c82u18r3kksq59tbmfa2h710.apps.googleusercontent.com",
    // expoClientId aynı web client id olacak
    expoClientId: "1034476340752-6aeo7hl7c82u18r3kksq59tbmfa2h710.apps.googleusercontent.com",
  });
  
  // Debug için request'i logla
  useEffect(() => {
    if (request) {
      console.log("=================================");
      console.log("REDIRECT URI:", request.redirectUri);
      console.log("=================================");
    }
  }, [request]);

  // Google Auth yanıtını işle
  useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      if (authentication?.accessToken) {
        fetchUserInfo(authentication.accessToken);
      }
    }
  }, [response]);

  // Kullanıcı bilgilerini Google'dan al
  const fetchUserInfo = async (accessToken: string) => {
    try {
      setIsLoading(true);
      const res = await fetch("https://www.googleapis.com/userinfo/v2/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const userInfo = await res.json();

      const userProfile: UserProfile = {
        id: userInfo.id,
        name: userInfo.name || userInfo.given_name || "Kullanıcı",
        email: userInfo.email,
        photoUrl: userInfo.picture,
      };

      await AsyncStorage.setItem(USER_KEY, JSON.stringify(userProfile));
      setUser(userProfile);

      // Verileri senkronize et
      console.log("Veriler buluta yedekleniyor...");
    } catch (error) {
      console.log("Kullanıcı bilgisi alma hatası:", error);
      Alert.alert("Hata", "Kullanıcı bilgileri alınamadı.");
    } finally {
      setIsLoading(false);
    }
  };

  // Uygulama açıldığında verileri yükle
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);

      // Ayarları yükle
      const savedSettings = await AsyncStorage.getItem(SETTINGS_KEY);
      console.log("Yüklenen ayarlar:", savedSettings);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        // Eksik alanları varsayılanlarla doldur
        setSettings({
          ...defaultSettings,
          ...parsed,
        });
      }

      // Kullanıcı bilgilerini yükle
      const savedUser = await AsyncStorage.getItem(USER_KEY);
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (error) {
      console.log("Veri yükleme hatası:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      setIsLoading(true);
      
      // Google OAuth akışını başlat
      const result = await promptAsync();
      
      if (result.type !== "success") {
        setIsLoading(false);
        if (result.type === "cancel") {
          // Kullanıcı iptal etti, sessizce çık
          return;
        }
        Alert.alert("Hata", "Google ile giriş yapılamadı. Lütfen tekrar deneyin.");
      }
      // Başarılı ise useEffect içinde fetchUserInfo çağrılacak
    } catch (error) {
      console.log("Giriş hatası:", error);
      Alert.alert("Hata", "Giriş yapılırken bir hata oluştu.");
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setIsLoading(true);
      await AsyncStorage.removeItem(USER_KEY);
      setUser(null);
    } catch (error) {
      console.log("Çıkış hatası:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateSettings = async (key: keyof Settings, value: boolean | string | null) => {
    console.log("updateSettings çağrıldı:", key, value);
    try {
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      console.log("Ayarlar kaydedildi:", newSettings);

      // Bildirim ayarlarını güncelle
      if (key === "dailyReminders") {
        if (value) {
          console.log("Bildirim izni isteniyor...");
          // Bildirim izni al
          const token = await registerForPushNotificationsAsync();
          console.log("Bildirim token:", token);
          if (token) {
            newSettings.notificationToken = token;
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            setSettings(newSettings);
            // Günlük hatırlatıcıyı planla
            await scheduleDailyReminder("Hedefin", 0);
            // Test bildirimi gönder
            console.log("Test bildirimi gönderiliyor...");
            await sendTestNotification();
            Alert.alert("Başarılı", "Günlük hatırlatıcılar aktif edildi. Her akşam 20:00'de bildirim alacaksınız.");
          } else {
            // İzin verilmedi, ayarı geri al
            console.log("Bildirim izni verilmedi");
            newSettings.dailyReminders = false;
            setSettings(newSettings);
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            Alert.alert("Uyarı", "Bildirim izni verilmedi. Lütfen ayarlardan izin verin.");
          }
        } else {
          await cancelAllNotifications();
        }
      }

      if (key === "motivationQuotes") {
        if (value) {
          const token = await registerForPushNotificationsAsync();
          if (token) {
            await scheduleMotivationQuote();
            Alert.alert("Başarılı", "Motivasyon sözleri aktif edildi. Her sabah 09:00'da günün sözünü alacaksınız.");
          } else {
            newSettings.motivationQuotes = false;
            setSettings(newSettings);
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            Alert.alert("Uyarı", "Bildirim izni verilmedi. Lütfen ayarlardan izin verin.");
          }
        }
      }
    } catch (error) {
      console.log("Ayar güncelleme hatası:", error);
    }
  };

  const resetAllData = async () => {
    try {
      setIsLoading(true);

      // Tüm bildirimleri iptal et
      await cancelAllNotifications();

      // Tüm verileri sil
      await AsyncStorage.clear();

      // Varsayılan değerlere dön
      setUser(null);
      setSettings(defaultSettings);
    } catch (error) {
      console.log("Veri sıfırlama hatası:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        user,
        isLoading,
        settings,
        signInWithGoogle,
        signOut,
        updateSettings,
        resetAllData,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
