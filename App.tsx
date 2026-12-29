import { ActivityIndicator, View, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ThemeProvider } from "./src/theme/ThemeProvider";
import { useLoadFonts } from "./src/theme/loadFonts";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { GoalsProvider } from "./src/store/goalsStore";
import { SettingsProvider } from "./src/store/settingsStore";
import { XPToast } from "./src/ui/XPToast";
import { initializeAds } from "./src/utils/admob";
import { initializeTelemetry } from "./src/utils/telemetry";

export default function App() {
  const fontsLoaded = useLoadFonts();

  // AdMob'u başlat
  useEffect(() => {
    initializeAds();
    void initializeTelemetry();
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <SettingsProvider>
        <GoalsProvider>
          <View style={{ flex: 1 }}>
            {Platform.OS === "ios" && <StatusBar style="light" />}
            <AppNavigator />
            <XPToast />
          </View>
        </GoalsProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

