// src/screens/HomeScreen.tsx
import React, { useState, useRef } from "react";
import { View, Pressable, ImageBackground, FlatList, Modal, ScrollView, TouchableOpacity, Alert, useWindowDimensions, Platform } from "react-native";
import { useTheme } from "../theme/ThemeProvider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "../ui/ThemedText";
import { PrimaryButton } from "../ui/PrimaryButton";
import { styles } from "./home.styles";
import { useGoals } from "../store/goalsStore";
import { useSettings } from "../store/settingsStore";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/AppNavigator";
import { getDailyQuote } from "../utils/notifications";
import { getPopularTemplates, GoalTemplate } from "../data/goalTemplates";
import { BannerAd } from "../ui/BannerAd";
import { RewardModal, RewardType } from "../ui/RewardModal";
import { showRewardedAd, isRewardedAdReady, loadRewardedAd } from "../utils/admob";

// Helper Functions
function getCategoryIcon(category: string) {
  switch (category) {
    case "Sağlık": return "heart";
    case "Kariyer": return "briefcase";
    case "Kişisel": return "person";
    case "Finans": return "wallet-outline";
    default: return "flag";
  }
}

function getCategoryColor(category: string, tokens: any) {
  switch (category) {
    case "Sağlık": return tokens.colors.status.success;
    case "Kariyer": return tokens.colors.primary;
    case "Kişisel": return tokens.colors.status.info;
    case "Finans": return tokens.colors.status.warning;
    default: return tokens.colors.primary;
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case "done": return "checkmark-circle";
    case "paused": return "pause-circle";
    case "active": return "timer";
    default: return "radio-button-on";
  }
}

function getStatusColor(status: string, tokens: any) {
  switch (status) {
    case "done": return tokens.colors.status.success;
    case "paused": return "rgba(255,255,255,0.4)";
    case "active": return tokens.colors.status.warning;
    default: return tokens.colors.primary;
  }
}

function getDaysRemaining(dueDate?: string): string {
  if (!dueDate) return "Devam Ediyor";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diff = due.getTime() - today.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return "Süresi Doldu";
  if (days === 0) return "Bugün";
  if (days === 1) return "1 Gün Kaldı";
  return `${days} Gün Kaldı`;
}

// Components
function StatCard({
  value,
  label,
  icon,
}: {
  value: string;
  label: string;
  icon: React.ReactNode;
}) {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: tokens.colors.surface.dark,
          borderColor: tokens.colors.border.subtleDark,
          alignItems: "center",
          justifyContent: "center",
        },
      ]}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: "rgba(255,255,255,0.08)",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
        }}
      >
        {icon}
      </View>
      <ThemedText
        variant="title"
        style={{ fontSize: tokens.typography.fontSize["3xl"], textAlign: "center" }}
      >
        {value}
      </ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: 6, textAlign: "center" }}>
        {label}
      </ThemedText>
    </View>
  );
}

function ProgressBar({ value }: { value: number }) {
  const { tokens } = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      style={[
        styles.progressTrack,
        { backgroundColor: "rgba(255,255,255,0.10)" },
      ]}
    >
      <View
        style={[
          styles.progressFill,
          { width: `${pct * 100}%`, backgroundColor: tokens.colors.primary },
        ]}
      />
    </View>
  );
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const { goals, stats, focusGoal, focusGoalId, setFocusGoalId, deleteGoal, addXP, rescueStreak, hasIncompleteGoalToday } = useGoals();
  const { settings, addExtraMotivations, getBonusMotivations, updateSettings } = useSettings();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dailyQuote = getDailyQuote(settings.userName);
  const { height: screenHeight } = useWindowDimensions();

  const [showAllGoals, setShowAllGoals] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["Sağlık", "Kariyer", "Kişisel", "Finans"]);
  const [showAllCategories, setShowAllCategories] = useState(true);
  const [sortBy, setSortBy] = useState<"date-asc" | "date-desc" | "name" | "status" | "progress">("date-asc");
  const [showCategoryFilter, setShowCategoryFilter] = useState(false);
  const [showSortFilter, setShowSortFilter] = useState(false);
  const [categoryButtonLayout, setCategoryButtonLayout] = useState({ y: 0, height: 0 });
  const [sortButtonLayout, setSortButtonLayout] = useState({ y: 0, height: 0 });
  const [categoryDropdownUp, setCategoryDropdownUp] = useState(false);
  const [sortDropdownUp, setSortDropdownUp] = useState(false);
  const [bulkSelectMode, setBulkSelectMode] = useState(false);
  const [selectFocusMode, setSelectFocusMode] = useState(false);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showModalMenu, setShowModalMenu] = useState(false);
  const [showRewardModal, setShowRewardModal] = useState(false);
  const [isLoadingAd, setIsLoadingAd] = useState(false);
  const [pendingReward, setPendingReward] = useState<RewardType | null>(null);
  const [bonusMotivations, setBonusMotivations] = useState<string[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const categoryButtonRef = useRef<View>(null);
  const sortButtonRef = useRef<View>(null);

  // Bonus motivasyonları yükle
  React.useEffect(() => {
    const bonus = getBonusMotivations();
    setBonusMotivations(bonus);
  }, [settings.bonusMotivations]);

  React.useEffect(() => {
    if (!settings.hasSeenOnboarding) {
      setShowOnboarding(true);
      setOnboardingStep(0);
    }
  }, [settings.hasSeenOnboarding]);

  // Hediye butonuna basınca modal aç
  const handleGiftPress = () => {
    setShowRewardModal(true);
  };

  // Ödül seçildiğinde reklam göster
  const handleSelectReward = async (type: RewardType) => {
    setShowRewardModal(false);
    setPendingReward(type);
    
    // Reklam yükle ve göster
    setIsLoadingAd(true);
    
    if (!isRewardedAdReady()) {
      try {
        await loadRewardedAd();
      } catch (error) {
        Alert.alert("Hata", "Reklam yüklenemedi. Lütfen daha sonra tekrar deneyin.");
        setIsLoadingAd(false);
        setPendingReward(null);
        return;
      }
    }

    try {
      const rewarded = await showRewardedAd();
      setIsLoadingAd(false);
      
      if (rewarded) {
        // Ödülü ver
        await giveReward(type);
      }
    } catch (error) {
      Alert.alert("Hata", "Reklam gösterilemedi. Lütfen daha sonra tekrar deneyin.");
      setIsLoadingAd(false);
    }
    
    setPendingReward(null);
  };

  // Ödülü ver
  const giveReward = async (type: RewardType) => {
    switch (type) {
      case "xp":
        addXP(50, "goal_complete");
        Alert.alert("Tebrikler!", "+50 XP kazandın!");
        break;
      case "streak":
        const activeGoal = goals.find(g => g.status === "active");
        if (activeGoal) {
          rescueStreak(activeGoal.id);
          Alert.alert("Tebrikler!", "Serin kurtarıldı!");
        }
        break;
      case "motivation":
        const newMotivations = await addExtraMotivations();
        setBonusMotivations(newMotivations);
        Alert.alert("Tebrikler!", "3 yeni motivasyon sözü eklendi! Ana sayfada görebilirsin.");
        break;
    }
  };

  const sortedGoals = [...goals]
    .filter((g) => selectedCategories.includes(g.category))
    .sort((a, b) => {
      if (focusGoalId === a.id) return -1;
      if (focusGoalId === b.id) return 1;

      switch (sortBy) {
        case "date-asc":
          const aDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const bDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return aDate - bDate;
        case "date-desc":
          const aDate2 = a.dueDate ? new Date(a.dueDate).getTime() : -Infinity;
          const bDate2 = b.dueDate ? new Date(b.dueDate).getTime() : -Infinity;
          return bDate2 - aDate2;
        case "name":
          return a.title.localeCompare(b.title, "tr");
        case "status":
          const statusOrder = { active: 0, paused: 1, done: 2 };
          return (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3);
        case "progress":
          return b.progressPct - a.progressPct;
        default:
          return 0;
      }
    });

  const focus = focusGoal ?? null;
  const focusTitle = focus?.title ?? "Odak hedef seç";
  const focusCategory = focus?.category ?? "Bir hedefi yıldızla";
  const focusPct = focus?.progressPct ?? 0;
  const focusStatusLabel = !focus ? "SEÇİLMEDİ" : focus.status === "done" ? "TAMAMLANDI" : focus.status === "paused" ? "BEKLEMEDE" : "AKTİF";
  const focusStatusColor = !focus ? "rgba(255,255,255,0.55)" : focus.status === "done" ? tokens.colors.status.success : focus.status === "paused" ? tokens.colors.status.warning : tokens.colors.status.success;

  return (
    <View style={[styles.screen, { backgroundColor: tokens.colors.background.dark }]}>
      {/* Sabit Header */}
      <View style={{ 
        paddingHorizontal: 18, 
        paddingTop: Platform.OS === "ios" ? Math.max(22, insets.top + 8) : 22,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255,255,255,0.06)",
        alignItems: "center",
        justifyContent: "center",
      }}>
        <ThemedText variant="title" style={[styles.screenTitle, { textAlign: "center" }]}>
          Hedeflerim
        </ThemedText>
      </View>

      <FlatList
        data={sortedGoals}
        keyExtractor={(g) => g.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.otherList}
        scrollIndicatorInsets={{ bottom: 0 }}
        ListHeaderComponent={
          <View style={[styles.content, { backgroundColor: tokens.colors.background.dark, paddingTop: 0 }]}>
            {/* Üst Banner Reklam */}
            <View style={{ marginTop: 20, marginBottom: 20 }}>
              <BannerAd />
            </View>

            {/* Hızlı Başla - Sadece hedef yoksa veya az hedef varsa göster */}
            {goals.length < 3 && (
              <>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <ThemedText variant="subtitle" style={{ fontSize: 18, fontWeight: "600" }}>
                    Hızlı Başla
                  </ThemedText>
                  <Pressable onPress={() => navigation.navigate("NewGoal", { showTemplates: true })}>
                    <ThemedText style={{ color: tokens.colors.primary, fontSize: 14 }}>
                      Tümünü Gör
                    </ThemedText>
                  </Pressable>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
                >
                  {getPopularTemplates().map((template) => (
                    <TouchableOpacity
                      key={template.id}
                      style={{
                        width: 160,
                        minHeight: 160,
                        backgroundColor: tokens.colors.surface.dark,
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 1,
                        borderColor: template.color + "30",
                      }}
                      onPress={() => navigation.navigate("NewGoal", { templateId: template.id })}
                    >
                      <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: template.color + "20",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: 12,
                      }}>
                        <Ionicons name={template.icon as any} size={20} color={template.color} />
                      </View>
                      <ThemedText style={{ fontSize: 13, fontWeight: "600", marginBottom: 4, flexWrap: "wrap" }} numberOfLines={2}>
                        {template.title}
                      </ThemedText>
                      <ThemedText color="secondary" style={{ fontSize: 11, flexWrap: "wrap" }} numberOfLines={2}>
                        {template.description}
                      </ThemedText>
                      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
                        <Ionicons name="time-outline" size={12} color={tokens.colors.text.secondary} />
                        <ThemedText color="secondary" style={{ fontSize: 11, marginLeft: 4 }}>
                          {template.duration} gün
                        </ThemedText>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={{ height: 16 }} />
              </>
            )}

            {/* Günün Sözü Kartı */}
            {settings.motivationQuotes && (
              <View style={{
                backgroundColor: "rgba(147, 51, 234, 0.15)",
                borderRadius: 16,
                padding: 16,
                marginBottom: 20,
                borderLeftWidth: 4,
                borderLeftColor: "#9333ea",
              }}>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                  <Ionicons name="sparkles" size={18} color="#9333ea" />
                  <ThemedText style={{ fontSize: 13, fontWeight: "600", color: "#9333ea", marginLeft: 6 }}>
                    GÜNÜN SÖZÜ
                  </ThemedText>
                </View>
                <ThemedText style={{ fontSize: 15, lineHeight: 22, fontStyle: "italic" }}>
                  "{dailyQuote}"
                </ThemedText>
              </View>
            )}

            {/* Bonus Motivasyon Kartı - Reklam ödülü */}
            {bonusMotivations.length > 0 && (
              <View style={{
                backgroundColor: "rgba(241, 196, 15, 0.15)",
                borderRadius: 16,
                padding: 16,
                marginBottom: 20,
                borderLeftWidth: 4,
                borderLeftColor: "#F1C40F",
              }}>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
                  <Ionicons name="gift" size={18} color="#F1C40F" />
                  <ThemedText style={{ fontSize: 13, fontWeight: "600", color: "#F1C40F", marginLeft: 6 }}>
                    BONUS MOTİVASYON
                  </ThemedText>
                </View>
                {bonusMotivations.map((motivation, index) => (
                  <View key={index} style={{ 
                    marginBottom: index < bonusMotivations.length - 1 ? 12 : 0,
                    paddingBottom: index < bonusMotivations.length - 1 ? 12 : 0,
                    borderBottomWidth: index < bonusMotivations.length - 1 ? 1 : 0,
                    borderBottomColor: "rgba(241, 196, 15, 0.2)",
                  }}>
                    <ThemedText style={{ fontSize: 14, lineHeight: 20, fontStyle: "italic" }}>
                      "{motivation}"
                    </ThemedText>
                  </View>
                ))}
              </View>
            )}

            {/* Stats */}
            <View style={styles.statsRow}>
              <StatCard value={String(stats.completed)} label="Tamamlanan" icon={<Ionicons name="checkmark-circle" size={24} color={tokens.colors.primary} />} />
              <StatCard value={String(stats.active)} label="Devam Eden" icon={<Ionicons name="timer" size={24} color={tokens.colors.status.warning} />} />
              <StatCard value={String(stats.paused)} label="Bekleyen" icon={<Ionicons name="pause-circle" size={24} color="rgba(255,255,255,0.5)" />} />
            </View>

            {/* Focus Card */}
            <ThemedText variant="subtitle" style={styles.focusTitle}>
              Bugünün Odak Noktası
            </ThemedText>

            <Pressable
              onPress={() => {
                if (focus) {
                  navigation.navigate("GoalDetail", { id: focus.id });
                } else {
                  setSelectFocusMode(true);
                  setShowAllGoals(true);
                }
              }}
              style={[styles.focusCard, { backgroundColor: tokens.colors.surface.dark, borderColor: tokens.colors.border.subtleDark }]}
            >
              <View style={styles.cardTopRow}>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="title" style={{ fontSize: 26 }}>
                    {focusTitle}
                  </ThemedText>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                    {focusTitle !== "Odak hedef seç" && (
                      <Ionicons name={getCategoryIcon(focusCategory) as any} size={16} color={getCategoryColor(focusCategory, tokens)} />
                    )}
                    <ThemedText variant="body" color="secondary">
                      {focusCategory}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.badgeWrap}>
                  <View style={[styles.badge, { borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(255,255,255,0.06)" }]}>
                    <ThemedText variant="caption" style={{ color: focusStatusColor }}>
                      {focusStatusLabel}
                    </ThemedText>
                  </View>
                </View>
              </View>

              {focusTitle !== "Odak hedef seç" && (
                <>
                  <View style={styles.amountRow}>
                    <View style={styles.baselineRow}>
                      <ThemedText variant="title" style={{ fontSize: 34 }}>
                        {focusPct}
                      </ThemedText>
                      <ThemedText variant="body" color="secondary">
                        / 100
                      </ThemedText>
                    </View>
                    <ThemedText variant="subtitle" style={{ color: tokens.colors.primary }}>
                      {focusPct}%
                    </ThemedText>
                  </View>
                  <ProgressBar value={focusPct / 100} />
                  <View style={{
                    marginTop: 16,
                    height: 120,
                    borderRadius: 16,
                    backgroundColor: "rgba(19, 127, 236, 0.15)",
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: "rgba(19, 127, 236, 0.3)",
                  }}>
                    <Ionicons name="rocket-outline" size={40} color="rgba(19, 127, 236, 0.6)" />
                    <ThemedText style={{ marginTop: 8, fontSize: 14, color: "rgba(255,255,255,0.6)" }}>
                      Hedefe doğru ilerliyorsun!
                    </ThemedText>
                  </View>
                </>
              )}

              {focusTitle === "Odak hedef seç" && (
                <View style={{ marginTop: 16, paddingVertical: 24, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="star-outline" size={40} color="rgba(255,255,255,0.3)" style={{ marginBottom: 12 }} />
                  <ThemedText variant="body" color="secondary" style={{ textAlign: "center", marginBottom: 16 }}>
                    Bir hedefi yıldızlayarak veya listeden seçerek odak hedef belirle
                  </ThemedText>
                  <PrimaryButton
                    title="Hedef Seç"
                    onPress={() => {
                      setSelectFocusMode(true);
                      setShowAllGoals(true);
                    }}
                  />
                </View>
              )}
            </Pressable>

            {/* Filters */}
            <View style={styles.otherWrap}>
              <View style={styles.otherHeader}>
                <ThemedText variant="subtitle" style={styles.otherTitle}>
                  Diğer Hedefler
                </ThemedText>
                <Pressable
                  onPress={() => {
                    setSelectFocusMode(false);
                    setShowAllGoals(true);
                  }}
                >
                  <ThemedText variant="body" style={{ color: tokens.colors.primary, fontSize: 16 }}>
                    Tümünü Gör
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ alignItems: "center", justifyContent: "center", paddingVertical: 60 }}>
            <Ionicons name="flag-outline" size={48} color="rgba(255,255,255,0.3)" style={{ marginBottom: 16 }} />
            <ThemedText variant="subtitle" style={{ fontSize: 18, marginBottom: 8 }}>
              Henüz hedef yok
            </ThemedText>
            <ThemedText variant="body" color="secondary" style={{ marginBottom: 24, textAlign: "center" }}>
              Yeni bir hedef oluşturarak başla
            </ThemedText>
            <PrimaryButton title="Yeni Hedef Oluştur" onPress={() => navigation.navigate("NewGoal")} />
          </View>
        }
        renderItem={({ item: g, index }) => {
          if (index >= 5) return null;
          
          // Açıklama balonu - ilk item'den önce
          if (index === 0) {
            return (
              <View>
                <View style={{ marginHorizontal: 18, marginBottom: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "rgba(19, 127, 236, 0.1)", borderRadius: 8, borderWidth: 1, borderColor: "rgba(19, 127, 236, 0.2)" }}>
                  <ThemedText variant="body" color="secondary" style={{ fontSize: 12, lineHeight: 18 }}>
                    Burada sadece favori hedefiniz ve son eklenen 4 hedefiniz gösterilmektedir. Tüm hedeflerinizi görmek, filtrelemek ve yönetmek için "Tümünü Gör" butonuna tıklayın.
                  </ThemedText>
                </View>
                <Pressable
                  onPress={() => navigation.navigate("GoalDetail", { id: g.id })}
                  style={[styles.otherItem, { backgroundColor: tokens.colors.surface.dark, borderColor: "rgba(255,255,255,0.10)", position: "relative" }]}
                >
                  {g.status !== "done" && g.status !== "paused" && (
                    <View style={{ position: "absolute", top: 12, right: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}>
                      <ThemedText variant="caption" style={{ fontSize: 11, color: "rgba(255,255,255,0.7)" }}>
                        {g.dueDate ? getDaysRemaining(g.dueDate) : (g.status === "active" ? "Devam Ediyor" : "")}
                      </ThemedText>
                    </View>
                  )}

                  <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Ionicons name={getCategoryIcon(g.category) as any} size={22} color={getCategoryColor(g.category, tokens)} />
                    </View>

                    <View style={{ flex: 1 }}>
                      <ThemedText variant="subtitle" style={styles.goalTitle}>
                        {g.title}
                      </ThemedText>
                      <ThemedText variant="body" color="secondary" style={{ marginTop: 6 }}>
                        {g.category}
                      </ThemedText>
                      <View style={{ marginTop: 10 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                          <View style={[styles.otherProgressTrack, { backgroundColor: "rgba(255,255,255,0.10)", flex: 1 }]}>
                            <View style={[styles.otherProgressFill, { width: `${Math.max(0, Math.min(100, g.progressPct))}%`, backgroundColor: getCategoryColor(g.category, tokens) }]} />
                          </View>
                          <ThemedText variant="caption" color="secondary" style={{ minWidth: 30 }}>
                            {g.progressPct}%
                          </ThemedText>
                        </View>
                      </View>
                    </View>
                  </View>

                  {g.status === "done" && (
                    <View style={{ position: "absolute", top: 12, right: 12, zIndex: 10 }}>
                      <Ionicons name="checkmark-circle" size={24} color={tokens.colors.status.success} />
                    </View>
                  )}

                  {g.status === "paused" && (
                    <View style={{ position: "absolute", top: 12, right: 12, zIndex: 10 }}>
                      <Ionicons name="pause-circle" size={24} color="rgba(255,255,255,0.5)" />
                    </View>
                  )}
                </Pressable>
              </View>
            );
          }
          
          const categoryIcon = getCategoryIcon(g.category);
          const categoryColor = getCategoryColor(g.category, tokens);

          return (
            <Pressable
              onPress={() => navigation.navigate("GoalDetail", { id: g.id })}
              style={[styles.otherItem, { backgroundColor: tokens.colors.surface.dark, borderColor: "rgba(255,255,255,0.10)", position: "relative" }]}
            >
              {g.status !== "done" && g.status !== "paused" && (
                <View style={{ position: "absolute", top: 12, right: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}>
                  <ThemedText variant="caption" style={{ fontSize: 11, color: "rgba(255,255,255,0.7)" }}>
                    {g.dueDate ? getDaysRemaining(g.dueDate) : (g.status === "active" ? "Devam Ediyor" : "")}
                  </ThemedText>
                </View>
              )}

              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Ionicons name={categoryIcon as any} size={22} color={categoryColor} />
                </View>

                <View style={{ flex: 1 }}>
                  <ThemedText variant="subtitle" style={styles.goalTitle}>
                    {g.title}
                  </ThemedText>
                  <ThemedText variant="body" color="secondary" style={{ marginTop: 6 }}>
                    {g.category}
                  </ThemedText>
                  <View style={{ marginTop: 10 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View style={[styles.otherProgressTrack, { backgroundColor: "rgba(255,255,255,0.10)", flex: 1 }]}>
                        <View style={[styles.otherProgressFill, { width: `${Math.max(0, Math.min(100, g.progressPct))}%`, backgroundColor: categoryColor }]} />
                      </View>
                      <ThemedText variant="caption" color="secondary" style={{ minWidth: 30 }}>
                        {g.progressPct}%
                      </ThemedText>
                    </View>
                  </View>
                </View>
              </View>

              {g.status === "done" && (
                <View style={{ position: "absolute", top: 12, right: 12, zIndex: 10 }}>
                  <Ionicons name="checkmark-circle" size={24} color={tokens.colors.status.success} />
                </View>
              )}

              {g.status === "paused" && (
                <View style={{ position: "absolute", top: 12, right: 12, zIndex: 10 }}>
                  <Ionicons name="pause-circle" size={24} color="rgba(255,255,255,0.5)" />
                </View>
              )}
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View>
            {/* Alt Banner Reklam */}
            <View style={{ marginTop: 20 }}>
              <BannerAd />
            </View>
            <View style={{ height: 90 }} />
          </View>
        }
      />

      {/* Category Filter Modal */}
      <Modal visible={showCategoryFilter} animationType="fade" transparent={true} onRequestClose={() => setShowCategoryFilter(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)" }} onPress={() => setShowCategoryFilter(false)}>
          <View style={{ 
            position: "absolute", 
            [categoryDropdownUp ? "bottom" : "top"]: categoryDropdownUp ? screenHeight - categoryButtonLayout.y + 8 : categoryButtonLayout.y + categoryButtonLayout.height + 8,
            left: 18, 
            width: 220, 
            backgroundColor: tokens.colors.surface.dark, 
            borderRadius: 12, 
            borderWidth: 1, 
            borderColor: "rgba(255,255,255,0.1)", 
            overflow: "hidden" 
          }}>
            <Pressable 
              onPress={() => {
                setShowAllCategories(true);
                setSelectedCategories(["Sağlık", "Kariyer", "Kişisel", "Finans"]);
              }} 
              style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)", backgroundColor: showAllCategories ? "rgba(19, 127, 236, 0.2)" : "transparent" }}>
              <Ionicons name={showAllCategories ? "radio-button-on" : "radio-button-off"} size={18} color={tokens.colors.primary} style={{ marginRight: 12 }} />
              <ThemedText variant="body" style={{ fontSize: 13 }}>
                Tümü
              </ThemedText>
            </Pressable>
            {["Sağlık", "Kariyer", "Kişisel", "Finans"].map((cat) => (
              <Pressable 
                key={cat} 
                onPress={() => {
                  const newSelected = selectedCategories.includes(cat) 
                    ? selectedCategories.filter((c) => c !== cat)
                    : [...selectedCategories, cat];
                  setSelectedCategories(newSelected);
                  setShowAllCategories(newSelected.length === 4);
                }} 
                style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)", backgroundColor: selectedCategories.includes(cat) ? "rgba(19, 127, 236, 0.2)" : "transparent" }}>
                <Ionicons name={selectedCategories.includes(cat) ? "radio-button-on" : "radio-button-off"} size={18} color={tokens.colors.primary} style={{ marginRight: 12 }} />
                <ThemedText variant="body" style={{ fontSize: 13 }}>
                  {cat}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Sort Filter Modal */}
      <Modal visible={showSortFilter} animationType="fade" transparent={true} onRequestClose={() => setShowSortFilter(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)" }} onPress={() => setShowSortFilter(false)}>
          <View style={{ 
            position: "absolute", 
            [sortDropdownUp ? "bottom" : "top"]: sortDropdownUp ? screenHeight - sortButtonLayout.y + 8 : sortButtonLayout.y + sortButtonLayout.height + 8,
            right: 18, 
            width: 220, 
            backgroundColor: tokens.colors.surface.dark, 
            borderRadius: 12, 
            borderWidth: 1, 
            borderColor: "rgba(255,255,255,0.1)", 
            overflow: "hidden" 
          }}>
            {[{ key: "date-asc", label: "Tarihe Göre (Yakın → Uzak)" }, { key: "date-desc", label: "Tarihe Göre (Uzak → Yakın)" }, { key: "name", label: "Alfabetik (A → Z)" }, { key: "progress", label: "İlerleme (Yüksek → Düşük)" }, { key: "status", label: "Duruma Göre" }].map((option) => (
              <Pressable key={option.key} onPress={() => { setSortBy(option.key as any); setShowSortFilter(false); }} style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)", backgroundColor: sortBy === option.key ? "rgba(19, 127, 236, 0.2)" : "transparent" }}>
                <Ionicons name={sortBy === option.key ? "radio-button-on" : "radio-button-off"} size={18} color={tokens.colors.primary} style={{ marginRight: 12 }} />
                <ThemedText variant="body" style={{ fontSize: 13 }}>
                  {option.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* All Goals Modal */}
      <Modal visible={showAllGoals} animationType="slide" transparent={false} onRequestClose={() => setShowAllGoals(false)}>
        <View style={[styles.screen, { backgroundColor: tokens.colors.background.dark }]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" }}>
            <Pressable
              onPress={() => {
                setShowAllGoals(false);
                setBulkSelectMode(false);
                setSelectedGoals([]);
                setSelectFocusMode(false);
              }}
            >
              <Ionicons name="chevron-back" size={28} color={tokens.colors.primary} />
            </Pressable>
            <ThemedText variant="subtitle" style={{ fontSize: 18 }}>
              Tüm Hedefler
            </ThemedText>
            {!bulkSelectMode && (
              <Pressable onPress={() => setShowModalMenu(!showModalMenu)}>
                <Ionicons name="ellipsis-vertical" size={28} color={tokens.colors.primary} />
              </Pressable>
            )}
            {bulkSelectMode && (
              <Pressable onPress={() => {
                setBulkSelectMode(false);
                setSelectedGoals([]);
              }}>
                <ThemedText variant="body" style={{ color: tokens.colors.primary }}>İptal Et</ThemedText>
              </Pressable>
            )}
          </View>

          {showModalMenu && !bulkSelectMode && (
            <View style={{ position: "absolute", top: 60, right: 18, backgroundColor: tokens.colors.surface.dark, borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", overflow: "hidden", zIndex: 100 }}>
              <Pressable 
                onPress={() => {
                  setBulkSelectMode(true);
                  setShowModalMenu(false);
                }}
                style={{ paddingHorizontal: 16, paddingVertical: 12 }}
              >
                <ThemedText variant="body" style={{ fontSize: 13 }}>Hedefleri Yönet/Sil</ThemedText>
              </Pressable>
            </View>
          )}

          {bulkSelectMode && (
            <View style={{ paddingHorizontal: 18, paddingVertical: 12, backgroundColor: "rgba(255, 100, 100, 0.1)", borderBottomWidth: 1, borderBottomColor: "rgba(255, 100, 100, 0.2)", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <ThemedText variant="body" style={{ color: "rgba(255, 100, 100, 1)", fontSize: 14 }}>
                {selectedGoals.length} hedef seçili
              </ThemedText>
              <Pressable
                onPress={() => {
                  selectedGoals.forEach(id => {
                    deleteGoal(id);
                  });
                  setSelectedGoals([]);
                  setBulkSelectMode(false);
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: "rgba(255, 100, 100, 0.2)", borderRadius: 8 }}
              >
                <Ionicons name="trash-outline" size={18} color="rgba(255, 100, 100, 1)" />
                <ThemedText variant="body" style={{ color: "rgba(255, 100, 100, 1)", fontSize: 13 }}>Sil</ThemedText>
              </Pressable>
            </View>
          )}

          <View style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 12, flexDirection: "row" }}>
            <Pressable 
              ref={categoryButtonRef}
              onPress={() => {
                categoryButtonRef.current?.measureInWindow((x, y, width, height) => {
                  const dropdownHeight = 200;
                  const spaceBelow = screenHeight - (y + height);
                  const shouldOpenUp = spaceBelow < dropdownHeight;
                  setCategoryDropdownUp(shouldOpenUp);
                  setCategoryButtonLayout({ y, height });
                  setShowCategoryFilter(true);
                });
              }}
              style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}>
              <View style={{ flex: 1 }}>
                <ThemedText variant="caption" style={{ color: "rgba(255,255,255,0.6)", marginBottom: 2 }}>
                  KATEGORİ
                </ThemedText>
                <ThemedText variant="body" style={{ color: "rgba(255,255,255,0.8)", fontSize: 13 }}>
                  {showAllCategories ? "Tümü" : `${selectedCategories.length} seçili`}
                </ThemedText>
              </View>
              <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.6)" />
            </Pressable>

            <Pressable 
              ref={sortButtonRef}
              onPress={() => {
                sortButtonRef.current?.measureInWindow((x, y, width, height) => {
                  const dropdownHeight = 240;
                  const spaceBelow = screenHeight - (y + height);
                  const shouldOpenUp = spaceBelow < dropdownHeight;
                  setSortDropdownUp(shouldOpenUp);
                  setSortButtonLayout({ y, height });
                  setShowSortFilter(true);
                });
              }}
              style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}>
              <View style={{ flex: 1 }}>
                <ThemedText variant="caption" style={{ color: "rgba(255,255,255,0.6)", marginBottom: 2 }}>
                  SIRALA
                </ThemedText>
                <ThemedText variant="body" style={{ color: "rgba(255,255,255,0.8)", fontSize: 13 }}>
                  {sortBy === "date-asc" ? "Yakın → Uzak" : sortBy === "date-desc" ? "Uzak → Yakın" : sortBy === "name" ? "A → Z" : sortBy === "progress" ? "Yüksek → Düşük" : "Duruma Göre"}
                </ThemedText>
              </View>
              <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.6)" />
            </Pressable>
          </View>

          <FlatList
            data={sortedGoals}
            keyExtractor={(g) => g.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: 18, paddingBottom: 12, gap: 12, paddingHorizontal: 18 }}
            renderItem={({ item: g }) => {
              const categoryIcon = getCategoryIcon(g.category);
              const categoryColor = getCategoryColor(g.category, tokens);
              const isSelected = selectedGoals.includes(g.id);

              return (
                <Pressable 
                  onPress={() => {
                    if (bulkSelectMode) {
                      setSelectedGoals(prev => 
                        prev.includes(g.id) 
                          ? prev.filter(id => id !== g.id)
                          : [...prev, g.id]
                      );
                    } else if (selectFocusMode) {
                      setFocusGoalId(g.id);
                      setShowAllGoals(false);
                      setSelectFocusMode(false);
                      Alert.alert("Odağınızı seçtiniz!", `"${g.title}" hedefi artık odak hedefiniz.`);
                    } else {
                      navigation.navigate("GoalDetail", { id: g.id });
                      setShowAllGoals(false);
                    }
                  }}
                  style={[styles.otherItem, { backgroundColor: isSelected ? "rgba(19, 127, 236, 0.2)" : tokens.colors.surface.dark, borderColor: isSelected ? tokens.colors.primary : "rgba(255,255,255,0.10)", position: "relative", marginHorizontal: 0, paddingLeft: bulkSelectMode ? 56 : 16 }]}
                >
                  {bulkSelectMode && (
                    <View style={{ position: "absolute", left: 16, top: 0, bottom: 0, justifyContent: "center", alignItems: "center" }}>
                      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: isSelected ? tokens.colors.primary : "rgba(255,255,255,0.3)", backgroundColor: isSelected ? tokens.colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
                        {isSelected && <Ionicons name="checkmark" size={14} color="white" />}
                      </View>
                    </View>
                  )}

                  {g.status !== "done" && g.status !== "paused" && (
                    <View style={{ position: "absolute", top: 12, right: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}>
                      <ThemedText variant="caption" style={{ fontSize: 11, color: "rgba(255,255,255,0.7)" }}>
                        {g.dueDate ? getDaysRemaining(g.dueDate) : (g.status === "active" ? "Devam Ediyor" : "")}
                      </ThemedText>
                    </View>
                  )}

                  <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Ionicons name={categoryIcon as any} size={22} color={categoryColor} />
                    </View>

                    <View style={{ flex: 1 }}>
                      <ThemedText variant="subtitle" style={styles.goalTitle}>
                        {g.title}
                      </ThemedText>
                      <ThemedText variant="body" color="secondary" style={{ marginTop: 6 }}>
                        {g.category}
                      </ThemedText>
                      <View style={{ marginTop: 10 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                          <View style={[styles.otherProgressTrack, { backgroundColor: "rgba(255,255,255,0.10)", flex: 1 }]}>
                            <View style={[styles.otherProgressFill, { width: `${Math.max(0, Math.min(100, g.progressPct))}%`, backgroundColor: categoryColor }]} />
                          </View>
                          <ThemedText variant="caption" color="secondary" style={{ minWidth: 30 }}>
                            {g.progressPct}%
                          </ThemedText>
                        </View>
                      </View>
                    </View>
                  </View>

                  {g.status === "done" && (
                    <View style={{ position: "absolute", top: 12, right: 12, zIndex: 10 }}>
                      <Ionicons name="checkmark-circle" size={24} color={tokens.colors.status.success} />
                    </View>
                  )}

                  {g.status === "paused" && (
                    <View style={{ position: "absolute", top: 12, right: 12, zIndex: 10 }}>
                      <Ionicons name="pause-circle" size={24} color="rgba(255,255,255,0.5)" />
                    </View>
                  )}
                </Pressable>
              );
            }}
            ListFooterComponent={null}
          />
        </View>
      </Modal>

      {showOnboarding && (
        <Modal visible={showOnboarding} transparent animationType="fade" onRequestClose={() => {
          setShowOnboarding(false);
          updateSettings("hasSeenOnboarding", true);
        }}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
            <View style={{ position: "absolute", top: 40, right: 20 }}>
              <Pressable
                onPress={() => {
                  setShowOnboarding(false);
                  updateSettings("hasSeenOnboarding", true);
                }}
                style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "rgba(15,23,42,0.9)" }}
              >
                <ThemedText style={{ fontSize: 12, color: "rgba(255,255,255,0.9)" }}>
                  Atla
                </ThemedText>
              </Pressable>
            </View>

            <View style={{ margin: 16, borderRadius: 20, padding: 20, backgroundColor: tokens.colors.surface.dark }}>
              <ThemedText variant="subtitle" style={{ fontSize: 18, marginBottom: 8 }}>
                {onboardingStep === 0 ? "Odak Hedef" : onboardingStep === 1 ? "Yeni Hedef Oluştur" : "Tüm Hedefler"}
              </ThemedText>
              <ThemedText color="secondary" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>
                {onboardingStep === 0
                  ? "Gün içinde odaklanacağın hedef burada gösterilir. Buradan odak hedef seçebilir ve ilerlemeni takip edebilirsin."
                  : onboardingStep === 1
                  ? "\"Yeni Hedef Oluştur\" ile yeni hedefler ekleyebilir, kategori ve adımlarını belirleyebilirsin."
                  : "\"Tümünü Gör\" ile tüm hedeflerini listeleyebilir, filtreleyebilir ve odak hedefini kolayca seçebilirsin."}
              </ThemedText>

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {[0, 1, 2].map((step) => (
                    <View
                      key={step}
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: onboardingStep === step ? tokens.colors.primary : "rgba(148,163,184,0.6)",
                      }}
                    />
                  ))}
                </View>
              </View>

              <Pressable
                onPress={() => {
                  if (onboardingStep >= 2) {
                    setShowOnboarding(false);
                    updateSettings("hasSeenOnboarding", true);
                  } else {
                    setOnboardingStep(prev => prev + 1);
                  }
                }}
                style={{
                  marginTop: 4,
                  paddingVertical: 12,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: tokens.colors.primary,
                }}
              >
                <ThemedText style={{ color: "white", fontWeight: "600" }}>
                  {onboardingStep >= 2 ? "Başla" : "Devam Et"}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}

      {/* Reward Modal */}
      <RewardModal
        visible={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        onSelectReward={handleSelectReward}
        hasIncompleteGoalToday={hasIncompleteGoalToday()}
      />

      {/* Ödüllü Reklam Butonu */}
      <TouchableOpacity
        onPress={handleGiftPress}
        disabled={isLoadingAd}
        style={{
          position: "absolute",
          bottom: 100,
          right: 16,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: "#F1C40F",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
          opacity: isLoadingAd ? 0.6 : 1,
        }}
      >
        <Ionicons name="gift" size={28} color="#1a1a2e" />
      </TouchableOpacity>
    </View>
  );
}
