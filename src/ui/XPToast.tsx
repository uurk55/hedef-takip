// src/ui/XPToast.tsx
import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemedText } from "./ThemedText";
import { useGoals, XPEvent } from "../store/goalsStore";

const XP_MESSAGES: Record<XPEvent["type"], { title: string; icon: string; color: string }> = {
  goal_complete: { title: "Hedef Tamamlandı!", icon: "trophy", color: "#F1C40F" },
  step_complete: { title: "Adım Tamamlandı!", icon: "checkmark-circle", color: "#22c55e" },
  daily_login: { title: "Hoş Geldin!", icon: "sunny", color: "#60a5fa" },
};

export function XPToast() {
  const { lastXPEvent, clearLastXPEvent } = useGoals();
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (lastXPEvent) {
      // Animasyonu başlat
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // 3 saniye sonra kapat
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(slideAnim, {
            toValue: -100,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => {
          clearLastXPEvent();
        });
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [lastXPEvent]);

  if (!lastXPEvent) return null;

  const config = XP_MESSAGES[lastXPEvent.type];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={[styles.toast, { borderColor: config.color + "50" }]}>
        <View style={[styles.iconContainer, { backgroundColor: config.color + "20" }]}>
          <Ionicons name={config.icon as any} size={24} color={config.color} />
        </View>
        <View style={styles.textContainer}>
          <ThemedText style={styles.title}>{config.title}</ThemedText>
          <View style={styles.xpRow}>
            <Ionicons name="star" size={16} color="#F1C40F" />
            <ThemedText style={styles.xpText}>+{lastXPEvent.amount} XP</ThemedText>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 60,
    left: 20,
    right: 20,
    zIndex: 9999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    marginLeft: 14,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  xpRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  xpText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#F1C40F",
    marginLeft: 6,
  },
});
