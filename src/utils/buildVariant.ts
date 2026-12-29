import { Platform } from "react-native";
import { applicationId } from "expo-application";
export const isAndroidAnalyticsPilot = Platform.OS === "android" && applicationId === "com.hedeftakip.app.analytics";
