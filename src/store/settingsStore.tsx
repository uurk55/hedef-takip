import { forgetTelemetryPreferences } from "../utils/telemetry";
// src/store/settingsStore.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import {
  registerForPushNotificationsAsync,
  scheduleDailyReminder,
  scheduleMotivationQuote,
  cancelAllNotifications,
  sendTestNotification,
} from "../utils/notifications";

interface Settings {
  dailyReminders: boolean;
  motivationQuotes: boolean;
  notificationToken: string | null;
  userName: string;
  extraMotivations: string[];
  bonusMotivationsDate: string;
  bonusMotivations: string[];
  hasSeenOnboarding: boolean;
  dailyReminderHour: number;
  dailyReminderMinute: number;
}

interface SettingsContextType {
  isLoading: boolean;
  settings: Settings;
  updateSettings: (key: keyof Settings, value: boolean | string | number | null) => Promise<void>;
  resetAllData: () => Promise<void>;
  updateUserName: (name: string) => Promise<void>;
  addExtraMotivations: () => Promise<string[]>; // Reklam ödülü - 3 söz döndürür
  getBonusMotivations: () => string[]; // Bugünkü bonus motivasyonları al
  updateDailyReminderTime: (hour: number, minute: number) => Promise<void>;
}

const SETTINGS_KEY = "@hedef_takip_settings";

const defaultSettings: Settings = {
  dailyReminders: false,
  motivationQuotes: false,
  notificationToken: null,
  userName: "",
  extraMotivations: [],
  bonusMotivationsDate: "",
  bonusMotivations: [],
  hasSeenOnboarding: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
};

// Ekstra motivasyon sözleri havuzu
const EXTRA_MOTIVATION_POOL = [
  "Başarı, her gün küçük adımlar atmakla başlar.",
  "Bugün yapacağın seçimler yarınını şekillendirir.",
  "Hedeflerine ulaşmak için tek ihtiyacın kararlılık.",
  "Her yeni gün, yeni bir başlangıç fırsatıdır.",
  "Disiplin, özgürlüğün anahtarıdır.",
  "Küçük ilerlemeler büyük sonuçlar doğurur.",
  "Başarısızlık, başarının öğretmenidir.",
  "Hayallerinin peşinden git, onlar seni bekliyor.",
  "Bugün zor olanı yap, yarın kolay olsun.",
  "Sen düşündüğünden çok daha güçlüsün.",
  "Her adım seni hedefe yaklaştırır.",
  "Vazgeçme, en zor anlar en değerli anlardır.",
];

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  // Uygulama açıldığında verileri yükle
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const savedSettings = await AsyncStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings({
          ...defaultSettings,
          ...parsed,
        });
      }
    } catch (error) {
      console.log("Veri yükleme hatası:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateDailyReminderTime = async (hour: number, minute: number) => {
    try {
      const newSettings = {
        ...settings,
        dailyReminderHour: hour,
        dailyReminderMinute: minute,
      };
      setSettings(newSettings);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      if (newSettings.dailyReminders) {
        await scheduleDailyReminder("Hedefin", 0, hour, minute);
      }
    } catch (error) {
      console.log("Hatırlatma saati güncelleme hatası:", error);
    }
  };

  const updateSettings = async (key: keyof Settings, value: boolean | string | number | null) => {
    try {
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));

      if (key === "dailyReminders") {
        if (value) {
          const token = await registerForPushNotificationsAsync();
          if (token) {
            newSettings.notificationToken = token;
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            setSettings(newSettings);
            await scheduleDailyReminder(
              "Hedefin",
              0,
              newSettings.dailyReminderHour,
              newSettings.dailyReminderMinute
            );
            await sendTestNotification();
            Alert.alert("Başarılı", "Günlük hatırlatıcılar aktif edildi.");
          } else {
            newSettings.dailyReminders = false;
            setSettings(newSettings);
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            Alert.alert("Uyarı", "Bildirim izni verilmedi.");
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
            Alert.alert("Başarılı", "Motivasyon sözleri aktif edildi.");
          } else {
            newSettings.motivationQuotes = false;
            setSettings(newSettings);
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            Alert.alert("Uyarı", "Bildirim izni verilmedi.");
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
      await cancelAllNotifications();
      await forgetTelemetryPreferences();
      await AsyncStorage.clear();
      setSettings(defaultSettings);
    } catch (error) {
      console.log("Veri sıfırlama hatası:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateUserName = async (name: string) => {
    try {
      const newSettings = { ...settings, userName: name };
      setSettings(newSettings);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.log("İsim güncelleme hatası:", error);
    }
  };

  const addExtraMotivations = async (): Promise<string[]> => {
    try {
      // Rastgele 3 motivasyon seç
      const shuffled = [...EXTRA_MOTIVATION_POOL].sort(() => Math.random() - 0.5);
      const newMotivations = shuffled.slice(0, 3);
      
      const today = new Date().toISOString().split("T")[0];
      const newSettings = { 
        ...settings, 
        bonusMotivations: newMotivations,
        bonusMotivationsDate: today,
      };
      setSettings(newSettings);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      
      return newMotivations;
    } catch (error) {
      console.log("Motivasyon ekleme hatası:", error);
      return [];
    }
  };

  // Bugünkü bonus motivasyonları al
  const getBonusMotivations = (): string[] => {
    const today = new Date().toISOString().split("T")[0];
    if (settings.bonusMotivationsDate === today && settings.bonusMotivations.length > 0) {
      return settings.bonusMotivations;
    }
    return [];
  };

  return (
    <SettingsContext.Provider
      value={{
        isLoading,
        settings,
        updateSettings,
        resetAllData,
        updateUserName,
        addExtraMotivations,
        getBonusMotivations,
        updateDailyReminderTime,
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

