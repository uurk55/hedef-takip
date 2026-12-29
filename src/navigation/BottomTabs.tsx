import { trackTelemetry, useTelemetryPreferences } from "../utils/telemetry";
// src/navigation/BottomTabs.tsx
import { useEffect, useMemo, useState } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View, Pressable, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { HomeScreen } from "../screens/HomeScreen";
import { CalendarScreen } from "../screens/CalendarScreen";
import { ReportsScreen } from "../screens/ReportsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { useTheme } from "../theme/ThemeProvider";
import type { RootStackParamList } from "./AppNavigator";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

const Tab = createBottomTabNavigator();

export function BottomTabs() {
  const insets = useSafeAreaInsets();
  const bottomMargin = Platform.OS === "ios" ? insets.bottom : 0;
  const { tokens } = useTheme();
  const [activeTab, setActiveTab] = useState("Ana Sayfa");
  const preferences=useTelemetryPreferences();
  useEffect(()=>{
    const section=({"Ana Sayfa":"home","Takvim":"calendar","Raporlar":"reports","Ayarlar":"settings"} as Record<string,string>)[activeTab];
    if(preferences.ready&&preferences.analytics&&section) void trackTelemetry("section_view",{section});
  },[activeTab,preferences.analytics,preferences.ready]);

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      tabBarActiveTintColor: tokens.colors.primary,
      tabBarInactiveTintColor: "rgba(255,255,255,0.45)",
      tabBarStyle: {
        backgroundColor: tokens.colors.background.dark,
        borderTopColor: "rgba(255,255,255,0.08)",
        height: 70 + bottomMargin,
        paddingTop: 8,
        paddingBottom: 10 + bottomMargin,
      },
      tabBarLabelStyle: {
        fontSize: 12,
        fontFamily: Platform.OS === "ios" ? "Inter_500Medium" : undefined,
      },
    }),
    [tokens, bottomMargin]
  );

  // FAB sadece Ana Sayfa ve Takvim'de görünsün
  const showFab = activeTab === "Ana Sayfa" || activeTab === "Takvim";

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator 
        screenOptions={screenOptions}
        screenListeners={{
          state: (e) => {
            const state = e.data.state;
            if (state) {
              const currentRoute = state.routes[state.index];
              setActiveTab(currentRoute.name);
            }
          },
        }}
      >
        <Tab.Screen
          name="Ana Sayfa"
          component={HomeScreen}
          options={{
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Takvim"
          component={CalendarScreen}
          options={{
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="calendar" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Raporlar"
          component={ReportsScreen}
          options={{
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="stats-chart" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Ayarlar"
          component={SettingsScreen}
          options={{
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings" size={size} color={color} />
            ),
          }}
        />
      </Tab.Navigator>

      {/* FAB: Sadece Ana Sayfa ve Takvim'de görünür */}
      {showFab && (
        <Pressable
          onPress={() => navigation.navigate("NewGoal")}
          style={[
            styles.fab,
            { backgroundColor: tokens.colors.primary, shadowColor: tokens.colors.primary, bottom: 86 + bottomMargin },
          ]}
        >
          <Ionicons name="add" size={28} color="white" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 18,
    bottom: 86,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});

