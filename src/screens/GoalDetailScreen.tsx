// src/screens/GoalDetailScreen.tsx
import React, { useState, useRef } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  PanResponder,
  Animated,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "../ui/ThemedText";
import { CircularProgress } from "../ui/CircularProgress";
import { useGoals, Step, GoalCategory } from "../store/goalsStore";
import { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "GoalDetail">;

const CATEGORY_ICONS: Record<GoalCategory, keyof typeof Ionicons.glyphMap> = {
  Sağlık: "fitness",
  Kariyer: "briefcase",
  Kişisel: "person",
  Finans: "wallet",
};

const CATEGORY_COLORS: Record<GoalCategory, string> = {
  Sağlık: "#22d3ee",
  Kariyer: "#4ECDC4",
  Kişisel: "#9B59B6",
  Finans: "#F1C40F",
};

export function GoalDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();

  const colors = {
    background: tokens.colors.background.dark,
    surface: tokens.colors.surface.dark,
    border: tokens.colors.border.surface,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
    primary: tokens.colors.primary,
  };

  const { getGoalById, toggleStep, addStep, removeStep, reorderSteps, toggleFocusGoal, focusGoalId, deleteGoal, updateGoalDescription } = useGoals();
  const goal = getGoalById(id);

  const [editMode, setEditMode] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStepTitle, setNewStepTitle] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [description, setDescription] = useState(goal?.description || "");

  // Drag state
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const itemHeight = 64;

  if (!goal) {
    return (
      <View style={[s.screen, { backgroundColor: colors.background }]}>
        <ThemedText>Hedef bulunamadı</ThemedText>
      </View>
    );
  }

  const catColor = CATEGORY_COLORS[goal.category];
  const catIcon = CATEGORY_ICONS[goal.category];
  const isFavorite = focusGoalId === id;

  // Tarih formatlama (kısa - Gün Ay formatı)
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
    return `${d.getDate()} ${months[d.getMonth()]}`;
  };

  // Tarih formatlama (tam - GG.AA.YYYY formatı)
  const formatDateFull = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
  };

  // Durum metni
  const getStatusLabel = () => {
    if (goal.status === "done") return "Tamamlandı";
    if (goal.status === "paused") return "Beklemede";
    return "Devam Ediyor";
  };

  const getStatusColor = () => {
    if (goal.status === "done") return "#22c55e";
    if (goal.status === "paused") return "#fbbf24";
    return "#6366f1";
  };

  // Tarih bilgisi metni (durum bazlı)
  const getDateInfo = () => {
    const today = new Date().toISOString().split('T')[0];
    
    if (goal.status === "done") {
      // Tamamlanan hedefler için Bitiş Tarihi
      const completedDate = goal.completedAt || goal.lastUpdatedAt || today;
      return `Bitiş Tarihi: ${formatDateFull(completedDate)}`;
    } else {
      // Devam eden/bekleyen hedefler için Son Güncelleme
      const lastUpdate = goal.lastUpdatedAt || goal.createdAt || today;
      return `Son Güncelleme: ${formatDateFull(lastUpdate)}`;
    }
  };

  const handleAddStep = () => {
    if (newStepTitle.trim()) {
      addStep(id, newStepTitle.trim());
      setNewStepTitle("");
      setShowAddModal(false);
    }
  };

  const handleUpdateProgress = () => {
    // Açıklamayı kaydet
    updateGoalDescription(id, description);
    // Ana sayfaya dön
    navigation.goBack();
  };

  const handleDeleteGoal = () => {
    setShowMenu(false);
    Alert.alert(
      "Hedefi Sil",
      "Bu hedefi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.",
      [
        { text: "İptal", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: () => {
            deleteGoal(id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const createPanResponder = (index: number) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => editMode,
      onMoveShouldSetPanResponder: () => editMode,
      onPanResponderGrant: () => {
        setDraggingIndex(index);
        dragY.setValue(0);
      },
      onPanResponderMove: (_, gesture) => {
        dragY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_, gesture) => {
        const moveBy = Math.round(gesture.dy / itemHeight);
        const newIndex = Math.max(0, Math.min(goal.steps.length - 1, index + moveBy));
        if (newIndex !== index) {
          reorderSteps(id, index, newIndex);
        }
        setDraggingIndex(null);
        dragY.setValue(0);
      },
    });
  };

  const renderStepItem = (step: Step, index: number) => {
    const isDragging = draggingIndex === index;
    const panResponder = createPanResponder(index);
    const isActive = index === goal.steps.filter(st => st.done).length;

    return (
      <Animated.View
        key={step.id}
        style={[
          s.stepItem,
          { borderBottomColor: colors.border },
          isDragging && {
            opacity: 0.7,
            backgroundColor: colors.surface,
            borderRadius: 12,
            zIndex: 1000,
            transform: [{ translateY: dragY }],
          },
        ]}
      >
        {editMode && (
          <View {...panResponder.panHandlers} style={s.dragHandle}>
            <Ionicons name="menu" size={20} color={colors.textSecondary} />
          </View>
        )}
        
        <TouchableOpacity
          onPress={() => !editMode && toggleStep(id, step.id)}
          style={[
            s.checkbox,
            {
              backgroundColor: step.done ? catColor : "transparent",
              borderColor: step.done ? catColor : colors.border,
            },
          ]}
        >
          {step.done && <Ionicons name="checkmark" size={16} color="#fff" />}
        </TouchableOpacity>

        <View style={s.stepContent}>
          <ThemedText
            style={[
              s.stepTitle,
              step.done && { textDecorationLine: "line-through", opacity: 0.5 },
            ]}
          >
            {step.title}
          </ThemedText>
          {isActive && !step.done && (
            <ThemedText style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
              Bugün planlandı
            </ThemedText>
          )}
        </View>

        {isActive && !step.done && !editMode && (
          <View style={[s.activeBadge, { backgroundColor: catColor + "20" }]}>
            <ThemedText style={{ fontSize: 12, color: catColor, fontWeight: "600" }}>Aktif</ThemedText>
          </View>
        )}

        {editMode && (
          <TouchableOpacity onPress={() => removeStep(id, step.id)} style={s.deleteBtn}>
            <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
          </TouchableOpacity>
        )}
      </Animated.View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View style={[s.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        {/* Header Bar: Geri + "Hedef Detayı" + Üç Nokta Menü */}
        <View style={s.headerBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.headerLeft}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
            <ThemedText style={s.headerTitle}>Hedef Detayı</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowMenu(true)}>
            <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Title Row: İkon + Başlık + Yıldız */}
        <View style={s.titleRow}>
          <View style={[s.catIcon, { backgroundColor: catColor }]}>
            <Ionicons name={catIcon} size={20} color="#fff" />
          </View>
          <ThemedText style={s.goalTitle} numberOfLines={1}>{goal.title}</ThemedText>
          <TouchableOpacity onPress={() => toggleFocusGoal(id)}>
            <Ionicons 
              name={isFavorite ? "star" : "star-outline"} 
              size={24} 
              color={isFavorite ? "#fbbf24" : colors.textSecondary} 
            />
          </TouchableOpacity>
        </View>

      <ScrollView 
        style={s.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Birleşik Progress Card + Stats */}
        <View style={[s.progressCard, { backgroundColor: colors.surface }]}>
          {/* Progress Ring */}
          <View style={s.ringWrapper}>
            <CircularProgress value={goal.progressPct} size={160} stroke={12} />
          </View>

          {/* Tarih Bilgi Satırı */}
          <View style={s.dateInfoRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
            <ThemedText style={{ color: colors.textSecondary, fontSize: 13, marginLeft: 6 }}>
              {getDateInfo()}
            </ThemedText>
          </View>

          {/* Stats Strip */}
          <View style={[s.statsStrip, { borderTopColor: colors.border }]}>
            <View style={s.statItem}>
              <ThemedText style={{ fontSize: 11, color: colors.textSecondary }}>Başlangıç</ThemedText>
              <ThemedText style={s.statValue}>{formatDate(goal.createdAt || new Date().toISOString())}</ThemedText>
            </View>
            <View style={[s.statDivider, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <ThemedText style={{ fontSize: 11, color: colors.textSecondary }}>Seri</ThemedText>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <ThemedText style={{ fontSize: 14 }}>🔥</ThemedText>
                <ThemedText style={s.statValue}>{goal.streak || 0} Gün</ThemedText>
              </View>
            </View>
            <View style={[s.statDivider, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <ThemedText style={{ fontSize: 11, color: colors.textSecondary }}>Durum</ThemedText>
              <ThemedText style={[s.statValue, { color: getStatusColor() }]}>{getStatusLabel()}</ThemedText>
            </View>
          </View>
        </View>

        {/* Açıklama Kutusu */}
        <View style={[s.descriptionCard, { backgroundColor: colors.surface }]}>
          <View style={s.descriptionHeader}>
            <Ionicons name="document-text-outline" size={18} color={colors.textSecondary} />
            <ThemedText style={{ color: colors.textSecondary, fontSize: 13, marginLeft: 8 }}>Açıklama</ThemedText>
          </View>
          <TextInput
            style={[s.descriptionInput, { color: colors.text }]}
            placeholder="Hedefin hakkında notlar ekle..."
            placeholderTextColor={colors.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Adımlar Section */}
        <View style={s.stepsHeader}>
          <ThemedText style={s.sectionTitle}>Adımlar</ThemedText>
          <TouchableOpacity onPress={() => setEditMode(!editMode)}>
            <ThemedText style={{ color: colors.primary, fontSize: 14 }}>
              {editMode ? "Bitti" : "Düzenle"}
            </ThemedText>
          </TouchableOpacity>
        </View>

        <View style={s.stepsList}>
          {goal.steps.map((step, index) => renderStepItem(step, index))}
        </View>

        {/* Add Step */}
        <TouchableOpacity style={s.addStepBtn} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add" size={20} color={colors.textSecondary} />
          <ThemedText style={{ color: colors.textSecondary, marginLeft: 8 }}>Yeni Adım Ekle</ThemedText>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom Button */}
      <View style={[s.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity 
          style={[s.primaryBtn, { backgroundColor: colors.primary }]}
          onPress={handleUpdateProgress}
        >
          <Ionicons name="refresh" size={20} color="#fff" />
          <ThemedText style={{ color: "#fff", fontWeight: "600", marginLeft: 8 }}>
            İlerlemeyi Güncelle
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* Add Step Modal */}
      <Modal visible={showAddModal} transparent animationType="fade" onRequestClose={() => setShowAddModal(false)}>
        <View style={s.modalBackdrop}>
          <Pressable style={s.modalOverlay} onPress={() => setShowAddModal(false)} />
          <View style={[s.modalCard, { backgroundColor: colors.surface }]}>
            <ThemedText style={{ fontSize: 17, fontWeight: "600" }}>Yeni Adım</ThemedText>
            <TextInput
              style={[s.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Adım başlığı..."
              placeholderTextColor={colors.textSecondary}
              value={newStepTitle}
              onChangeText={setNewStepTitle}
              autoFocus
            />
            <View style={s.modalActions}>
              <TouchableOpacity style={s.modalBtnGhost} onPress={() => setShowAddModal(false)}>
                <ThemedText style={{ color: colors.textSecondary }}>İptal</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity style={[s.modalBtnPrimary, { backgroundColor: colors.primary }]} onPress={handleAddStep}>
                <ThemedText style={{ color: "#fff", fontWeight: "600" }}>Ekle</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Menu Modal */}
      <Modal visible={showMenu} transparent animationType="fade" onRequestClose={() => setShowMenu(false)}>
        <Pressable style={s.menuBackdrop} onPress={() => setShowMenu(false)}>
          <View style={[s.menuCard, { backgroundColor: colors.surface, top: insets.top + 50 }]}>
            <TouchableOpacity style={s.menuItem} onPress={handleDeleteGoal}>
              <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
              <ThemedText style={{ marginLeft: 12, color: "#FF6B6B" }}>Hedefi Sil</ThemedText>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
    </KeyboardAvoidingView>
  );
}


const s = StyleSheet.create({
  screen: { flex: 1 },
  
  // Header Bar
  headerBar: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },

  // Title Row
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  catIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  goalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
  },

  content: { flex: 1, paddingHorizontal: 20 },

  // Progress Card (Birleşik)
  progressCard: {
    marginTop: 8,
    borderRadius: 24,
    overflow: "hidden",
  },
  ringWrapper: {
    paddingVertical: 28,
    alignItems: "center",
  },
  dateInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  statsStrip: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingVertical: 14,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    width: 1,
    height: "100%",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 4,
  },

  // Description Card
  descriptionCard: {
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
  },
  descriptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  descriptionInput: {
    fontSize: 14,
    lineHeight: 20,
    minHeight: 60,
    textAlignVertical: "top",
  },

  // Steps Section
  stepsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 32,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: "600" },

  stepsList: {},
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  dragHandle: {
    paddingRight: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  stepContent: {
    flex: 1,
    marginLeft: 14,
  },
  stepTitle: {
    fontSize: 15,
  },
  activeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  deleteBtn: {
    padding: 8,
  },

  addStepBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    marginTop: 8,
  },

  bottomBar: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 0,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  modalCard: {
    borderRadius: 20,
    padding: 20,
  },
  modalInput: {
    marginTop: 16,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 16,
  },
  modalBtnGhost: {
    height: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  modalBtnPrimary: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: "center",
  },

  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  menuCard: {
    position: "absolute",
    right: 16,
    borderRadius: 12,
    padding: 8,
    minWidth: 160,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
});
