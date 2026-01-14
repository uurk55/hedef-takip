// src/screens/CalendarScreen.tsx
import React, { useState, useMemo } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "../ui/ThemedText";
import { useGoals, GoalCategory, GOAL_CATEGORIES } from "../store/goalsStore";
import { BannerAd } from "../ui/BannerAd";

const { width } = Dimensions.get("window");
const DAY_SIZE = (width - 48) / 7;

const CATEGORY_COLORS: Record<GoalCategory, string> = {
  Sağlık: "#22d3ee",
  Kariyer: "#4ECDC4",
  Kişisel: "#9B59B6",
  Finans: "#F1C40F",
};

const CATEGORY_ICONS: Record<GoalCategory, keyof typeof Ionicons.glyphMap> = {
  Sağlık: "fitness",
  Kariyer: "briefcase",
  Kişisel: "person",
  Finans: "wallet",
};

export function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const navigation = useNavigation();
  const { goals } = useGoals();

  const colors = {
    background: tokens.colors.background.dark,
    surface: tokens.colors.surface.dark,
    border: tokens.colors.border.surface,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
    primary: tokens.colors.primary,
  };

  // Her zaman bugüne sıfırla
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [selectedCategory, setSelectedCategory] = useState<GoalCategory | "Tümü">("Tümü");

  // Sayfa her açıldığında bugüne dön
  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      setSelectedDate(new Date());
      setSelectedCategory("Tümü");
    });
    return unsubscribe;
  }, [navigation]);

  // Takvim verilerini hazırla (Pazartesi başlangıçlı)
  const calendarData = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    // Pazartesi başlangıçlı: 0=Pazar -> 6, 1=Pazartesi -> 0
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek < 0) startDayOfWeek = 6;

    const days: (number | null)[] = [];
    
    // Boş günler
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Ayın günleri
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    return { days, year, month };
  }, [selectedDate]);

  // Seçili günün hedeflerini ve aktivitelerini filtrele
  const selectedDayGoals = useMemo(() => {
    const dateStr = selectedDate.toISOString().split("T")[0];
    
    return goals.filter((goal) => {
      // Kategori filtresi
      if (selectedCategory !== "Tümü" && goal.category !== selectedCategory) {
        return false;
      }
      
      // O gün bir aktivite var mı kontrol et
      const createdDate = goal.createdAt;
      const lastUpdated = goal.lastUpdatedAt;
      const completedDate = goal.completedAt;
      
      // Başlangıç, güncelleme veya tamamlanma günü mü?
      return createdDate === dateStr || lastUpdated === dateStr || completedDate === dateStr;
    });
  }, [goals, selectedDate, selectedCategory]);

  // Günlerde gösterilecek indikatorlar - sadece aktivite olan günler
  const getDayIndicators = (day: number) => {
    const dateStr = new Date(calendarData.year, calendarData.month, day).toISOString().split("T")[0];
    
    const dayGoals = goals.filter((goal) => {
      const createdDate = goal.createdAt;
      const lastUpdated = goal.lastUpdatedAt;
      const completedDate = goal.completedAt;
      
      // Sadece o gün aktivite varsa göster
      return createdDate === dateStr || lastUpdated === dateStr || completedDate === dateStr;
    });

    if (dayGoals.length === 0) return [];
    
    const categories = [...new Set(dayGoals.map(g => g.category))];
    return categories.slice(0, 3);
  };

  const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const dayNames = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]; // Pazartesi başlangıçlı

  const formatSelectedDate = () => {
    const day = selectedDate.getDate();
    const month = monthNames[selectedDate.getMonth()];
    const dayNamesFull = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
    const dayName = dayNamesFull[selectedDate.getDay()];
    return `${day} ${month}, ${dayName}`;
  };

  const getActivityCount = () => {
    return selectedDayGoals.length;
  };

  return (
    <View style={[s.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <ThemedText style={{ fontSize: 18, fontWeight: "600" }}>
          {monthNames[calendarData.month]} {calendarData.year}
        </ThemedText>
        <TouchableOpacity>
          <Ionicons name="calendar-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hafta Numarası */}
        <View style={s.weekNumber}>
          <ThemedText color="secondary" style={{ fontSize: 13 }}>Hafta 4</ThemedText>
        </View>

        {/* Takvim */}
        <View style={s.calendar}>
          {/* Gün İsimleri */}
          <View style={s.dayNamesRow}>
            {dayNames.map((name) => (
              <View key={name} style={[s.dayCell, { width: DAY_SIZE }]}>
                <ThemedText color="secondary" style={{ fontSize: 12 }}>
                  {name}
                </ThemedText>
              </View>
            ))}
          </View>

          {/* Günler */}
          <View style={s.daysGrid}>
            {calendarData.days.map((day, index) => {
              if (day === null) {
                return <View key={`empty-${index}`} style={[s.dayCell, { width: DAY_SIZE }]} />;
              }

              const isSelected = day === selectedDate.getDate();
              const indicators = getDayIndicators(day);

              return (
                <TouchableOpacity
                  key={day}
                  style={[s.dayCell, { width: DAY_SIZE }]}
                  onPress={() => {
                    const newDate = new Date(calendarData.year, calendarData.month, day);
                    setSelectedDate(newDate);
                  }}
                >
                  <View
                    style={[
                      s.dayNumber,
                      isSelected && { backgroundColor: colors.primary },
                    ]}
                  >
                    <ThemedText
                      style={{
                        fontSize: 16,
                        fontWeight: isSelected ? "700" : "400",
                        color: isSelected ? "#fff" : colors.text,
                      }}
                    >
                      {day}
                    </ThemedText>
                  </View>
                  {indicators.length > 0 && (
                    <View style={s.indicators}>
                      {indicators.map((cat, idx) => (
                        <View
                          key={idx}
                          style={[s.indicator, { backgroundColor: CATEGORY_COLORS[cat] }]}
                        />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Seçili Gün Başlığı */}
        <View style={s.selectedDayHeader}>
          <View>
            <ThemedText style={{ fontSize: 24, fontWeight: "700" }}>
              {formatSelectedDate()}
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 14, marginTop: 4 }}>
              {getActivityCount() > 0 ? `${getActivityCount()} aktivite` : "Aktivite yok"}
            </ThemedText>
          </View>
        </View>

        {/* Kategori Filtreleri */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filters}
        >
          <TouchableOpacity
            style={[
              s.filterChip,
              selectedCategory === "Tümü" && { backgroundColor: colors.primary },
            ]}
            onPress={() => setSelectedCategory("Tümü")}
          >
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={selectedCategory === "Tümü" ? "#fff" : colors.textSecondary}
            />
            <ThemedText
              style={{
                color: selectedCategory === "Tümü" ? "#fff" : colors.textSecondary,
                marginLeft: 6,
                fontSize: 14,
                fontWeight: "600",
              }}
            >
              Tümü
            </ThemedText>
          </TouchableOpacity>

          {GOAL_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                s.filterChip,
                selectedCategory === cat && { backgroundColor: CATEGORY_COLORS[cat] },
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <View
                style={[
                  s.categoryDot,
                  { backgroundColor: selectedCategory === cat ? "#fff" : CATEGORY_COLORS[cat] },
                ]}
              />
              <ThemedText
                style={{
                  color: selectedCategory === cat ? "#fff" : colors.textSecondary,
                  marginLeft: 6,
                  fontSize: 14,
                  fontWeight: "600",
                }}
              >
                {cat}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Timeline - Hedef Kartları */}
        <View style={s.timeline}>
          {selectedDayGoals.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="calendar-outline" size={48} color={colors.textSecondary} />
              <ThemedText color="secondary" style={{ marginTop: 12, fontSize: 15 }}>
                Bu gün için aktivite yok
              </ThemedText>
            </View>
          ) : (
            selectedDayGoals.map((goal, index) => {
              const dateStr = selectedDate.toISOString().split("T")[0];
              let activityType = "";
              let activityColor = "";
              
              // Hedefin gerçek durumuna göre belirle
              if (goal.progressPct === 100 && goal.status === "done") {
                activityType = "Tamamlandı";
                activityColor = "#22c55e";
              } else if (goal.status === "paused") {
                activityType = "Beklemede";
                activityColor = "#fbbf24";
              } else if (goal.createdAt === dateStr && goal.progressPct === 0) {
                activityType = "Başlangıç";
                activityColor = colors.primary;
              } else if (goal.progressPct > 0 && goal.progressPct < 100) {
                activityType = "Devam Ediyor";
                activityColor = "#6366f1";
              } else if (goal.progressPct === 0) {
                activityType = "Başlangıç";
                activityColor = colors.primary;
              } else {
                activityType = "Devam Ediyor";
                activityColor = "#6366f1";
              }

              return (
                <View key={goal.id} style={s.timelineItem}>
                  {/* Timeline Line */}
                  <View style={s.timelineLineContainer}>
                    <View style={[s.timelineIcon, { backgroundColor: CATEGORY_COLORS[goal.category] }]}>
                      <Ionicons name={CATEGORY_ICONS[goal.category]} size={16} color="#fff" />
                    </View>
                    {index < selectedDayGoals.length - 1 && (
                      <View style={[s.timelineLine, { backgroundColor: colors.border }]} />
                    )}
                  </View>

                  {/* Goal Card */}
                  <TouchableOpacity
                    style={[s.goalCard, { backgroundColor: colors.surface }]}
                    onPress={() => {
                      // @ts-ignore - Navigation type issue
                      navigation.navigate("GoalDetail", { id: goal.id });
                    }}
                  >
                    <View style={s.goalCardHeader}>
                      <View style={[s.categoryBadge, { backgroundColor: CATEGORY_COLORS[goal.category] + "20" }]}>
                        <ThemedText style={{ color: CATEGORY_COLORS[goal.category], fontSize: 11, fontWeight: "600" }}>
                          {goal.category}
                        </ThemedText>
                      </View>
                      <View style={[s.activityBadge, { backgroundColor: activityColor + "20" }]}>
                        <ThemedText style={{ color: activityColor, fontSize: 11, fontWeight: "600" }}>
                          {activityType}
                        </ThemedText>
                      </View>
                    </View>

                    <ThemedText style={{ fontSize: 16, fontWeight: "600", marginTop: 8 }}>
                      {goal.title}
                    </ThemedText>

                    <View style={s.goalCardFooter}>
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Ionicons name="checkmark-done-outline" size={14} color={colors.textSecondary} />
                        <ThemedText color="secondary" style={{ fontSize: 13, marginLeft: 6 }}>
                          {goal.steps.filter(s => s.done).length}/{goal.steps.length} adım
                        </ThemedText>
                      </View>
                      
                      {/* Progress Bar */}
                      <View style={s.progressBarContainer}>
                        <View style={[s.progressBar, { width: `${goal.progressPct}%`, backgroundColor: activityColor }]} />
                      </View>
                      
                      <ThemedText color="secondary" style={{ fontSize: 13, fontWeight: "600" }}>
                        {goal.progressPct}%
                      </ThemedText>
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        {/* Alt Banner Reklam */}
        <View style={{ marginHorizontal: 20, marginTop: 20 }}>
          <BannerAd />
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  weekNumber: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  calendar: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  dayNamesRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  indicators: {
    flexDirection: "row",
    gap: 3,
    marginTop: 2,
  },
  indicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  selectedDayHeader: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filters: {
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timeline: {
    paddingHorizontal: 20,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 16,
  },
  timelineLineContainer: {
    width: 40,
    alignItems: "center",
  },
  timelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  goalCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    marginLeft: 12,
  },
  goalCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  goalCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  progressBarContainer: {
    flex: 1,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 2,
    marginHorizontal: 12,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
});
