// src/ui/RewardModal.tsx
// Ödül seçim modalı

import React from "react";
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemedText } from "./ThemedText";
import { useTheme } from "../theme/ThemeProvider";

export type RewardType = "xp" | "streak" | "motivation";

interface RewardOption {
  type: RewardType;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

const REWARD_OPTIONS: RewardOption[] = [
  {
    type: "xp",
    title: "+50 XP",
    description: "Seviye ilerlemeni hızlandır",
    icon: "star",
    color: "#F1C40F",
  },
  {
    type: "streak",
    title: "Seri Kurtarma",
    description: "Bugünkü seriyi koru",
    icon: "flame",
    color: "#FF6B6B",
  },
  {
    type: "motivation",
    title: "Ekstra Motivasyon",
    description: "3 yeni motivasyon sözü",
    icon: "sparkles",
    color: "#9333ea",
  },
];

interface RewardModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectReward: (type: RewardType) => void;
  hasIncompleteGoalToday: boolean;
}

export function RewardModal({
  visible,
  onClose,
  onSelectReward,
  hasIncompleteGoalToday,
}: RewardModalProps) {
  const { tokens } = useTheme();

  const colors = {
    surface: tokens.colors.surface.dark,
    border: tokens.colors.border.surface,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.backdrop}>
        <Pressable style={s.overlay} onPress={onClose} />
        <View style={[s.container, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={s.header}>
            <View style={s.giftIcon}>
              <Ionicons name="gift" size={32} color="#F1C40F" />
            </View>
            <ThemedText style={s.title}>Ödülünü Seç!</ThemedText>
            <ThemedText color="secondary" style={s.subtitle}>
              Reklam izleyerek ödül kazan
            </ThemedText>
          </View>

          {/* Ödül Seçenekleri */}
          <View style={s.options}>
            {REWARD_OPTIONS.map((option) => {
              // Seri kurtarma sadece bugün tamamlanmamış hedef varsa aktif
              const isDisabled =
                option.type === "streak" && !hasIncompleteGoalToday;

              return (
                <TouchableOpacity
                  key={option.type}
                  style={[
                    s.optionCard,
                    { borderColor: option.color + "40" },
                    isDisabled && s.optionDisabled,
                  ]}
                  onPress={() => !isDisabled && onSelectReward(option.type)}
                  disabled={isDisabled}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      s.optionIcon,
                      { backgroundColor: option.color + "20" },
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={24}
                      color={isDisabled ? "#666" : option.color}
                    />
                  </View>
                  <View style={s.optionText}>
                    <ThemedText
                      style={[
                        s.optionTitle,
                        isDisabled && { color: "#666" },
                      ]}
                    >
                      {option.title}
                    </ThemedText>
                    <ThemedText
                      color="secondary"
                      style={[
                        s.optionDesc,
                        isDisabled && { color: "#555" },
                      ]}
                    >
                      {isDisabled
                        ? "Bugün tamamlanmamış hedef yok"
                        : option.description}
                    </ThemedText>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={isDisabled ? "#444" : "#666"}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Kapat Butonu */}
          <TouchableOpacity style={s.closeBtn} onPress={onClose}>
            <ThemedText color="secondary">Vazgeç</ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  container: {
    width: "85%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  giftIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(241, 196, 15, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  options: {
    gap: 12,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  optionDisabled: {
    opacity: 0.5,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: {
    flex: 1,
    marginLeft: 14,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    alignItems: "center",
    paddingVertical: 16,
    marginTop: 8,
  },
});
