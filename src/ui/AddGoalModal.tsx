// src/ui/AddGoalModal.tsx
import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  TextInput,
  ScrollView,
  Platform,
} from "react-native";
import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "./ThemedText";
import { PrimaryButton } from "./PrimaryButton";

type Category = "Sağlık" | "Kariyer" | "Kişisel" | "Finans";
type GoalType = "Sayısal" | "Alışkanlık";

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { tokens } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        active
          ? { backgroundColor: tokens.colors.primary }
          : {
              backgroundColor: tokens.colors.surface.dark,
              borderColor: "rgba(255,255,255,0.10)",
              borderWidth: 1,
            },
      ]}
    >
      <ThemedText
        variant="caption"
        style={{ color: active ? "white" : tokens.colors.text.secondary }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function AddGoalModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { tokens } = useTheme();

  const categories: Category[] = useMemo(
    () => ["Sağlık", "Kariyer", "Kişisel", "Finans"],
    []
  );
  const goalTypes: GoalType[] = useMemo(() => ["Sayısal", "Alışkanlık"], []);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Sağlık");
  const [goalType, setGoalType] = useState<GoalType>("Sayısal");

  function onSave() {
    // Şimdilik sadece demo: kaydetme yok.
    // Bir sonraki adımda bunu state/store'a bağlayacağız.
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View />
      </Pressable>

      <View
        style={[
          styles.sheet,
          {
            backgroundColor: tokens.colors.surface.panelDark,
            borderTopColor: "rgba(255,255,255,0.10)",
          },
        ]}
      >
        <View style={styles.handle} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 18 }}
        >
          <ThemedText variant="title" style={{ fontSize: 22 }}>
            Hedef Ekle
          </ThemedText>

          {/* Hedef adı */}
          <ThemedText variant="caption" color="secondary" style={{ marginTop: 14 }}>
            Hedef Adı
          </ThemedText>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Örn: Su içme, kitap okuma..."
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={[
              styles.input,
              {
                backgroundColor: tokens.colors.surface.dark,
                borderColor: "rgba(255,255,255,0.10)",
                color: tokens.colors.text.primary,
                fontFamily: Platform.OS === "ios" ? "Inter_400Regular" : undefined,
              },
            ]}
          />

          {/* Kategori */}
          <ThemedText variant="caption" color="secondary" style={{ marginTop: 14 }}>
            Kategori
          </ThemedText>

          <View style={styles.chipRow}>
            {categories.map((c) => (
              <Chip
                key={c}
                label={c}
                active={c === category}
                onPress={() => setCategory(c)}
              />
            ))}
          </View>

          {/* Hedef tipi */}
          <ThemedText variant="caption" color="secondary" style={{ marginTop: 14 }}>
            Hedef Tipi
          </ThemedText>

          <View style={styles.chipRow}>
            {goalTypes.map((t) => (
              <Chip
                key={t}
                label={t}
                active={t === goalType}
                onPress={() => setGoalType(t)}
              />
            ))}
          </View>

          {/* Aksiyonlar */}
          <View style={{ marginTop: 18, gap: 10 }}>
            <PrimaryButton title="Kaydet" onPress={onSave} />
            <Pressable onPress={onClose} style={{ alignItems: "center", padding: 8 }}>
              <ThemedText variant="caption" color="secondary">
                Vazgeç
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },

  sheet: {
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },

  handle: {
    alignSelf: "center",
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginBottom: 12,
  },

  input: {
    marginTop: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
  },

  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 10,
  },

  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
});
