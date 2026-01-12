import { ActivityIndicator, View } from "react-native";
import { ThemeProvider } from "./src/theme/ThemeProvider";
import { useLoadFonts } from "./src/theme/loadFonts";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { GoalsProvider } from "./src/store/goalsStore";
import { SettingsProvider } from "./src/store/settingsStore";
import { XPToast } from "./src/ui/XPToast";

export default function App() {
  const fontsLoaded = useLoadFonts();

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
            <AppNavigator />
            <XPToast />
          </View>
        </GoalsProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}
