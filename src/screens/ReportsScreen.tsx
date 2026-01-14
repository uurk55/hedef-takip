// src/screens/ReportsScreen.tsx
import React, { useState, useMemo, useRef } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Share,
  Modal,
  Pressable,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import ViewShot from "react-native-view-shot";
import * as Sharing from "expo-sharing";

import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "../ui/ThemedText";
import { useGoals, GoalCategory, GOAL_CATEGORIES } from "../store/goalsStore";
import { BannerAd } from "../ui/BannerAd";

const { width } = Dimensions.get("window");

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

type TimeFilter = "Haftalık" | "Aylık" | "Yıllık" | "Tümü";

export function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const { goals } = useGoals();

  const colors = {
    background: tokens.colors.background.dark,
    surface: tokens.colors.surface.dark,
    border: tokens.colors.border.surface,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
    primary: tokens.colors.primary,
  };

  const [timeFilter, setTimeFilter] = useState<TimeFilter>("Haftalık");
  const [showShareModal, setShowShareModal] = useState(false);
  const shareCardRef = useRef<ViewShot>(null);

  // Tarih filtresine göre hedefleri filtrele
  const filteredGoals = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    return goals.filter(goal => {
      const createdDate = goal.createdAt ? new Date(goal.createdAt) : null;
      const lastUpdated = goal.lastUpdatedAt ? new Date(goal.lastUpdatedAt) : null;
      const completedDate = goal.completedAt ? new Date(goal.completedAt) : null;
      
      // En son aktivite tarihini bul
      const dates = [createdDate, lastUpdated, completedDate].filter(Boolean) as Date[];
      if (dates.length === 0) return true;
      
      const latestActivity = new Date(Math.max(...dates.map(d => d.getTime())));
      
      switch (timeFilter) {
        case "Haftalık": {
          const weekAgo = new Date(today);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return latestActivity >= weekAgo;
        }
        case "Aylık": {
          const monthAgo = new Date(today);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          return latestActivity >= monthAgo;
        }
        case "Yıllık": {
          const yearAgo = new Date(today);
          yearAgo.setFullYear(yearAgo.getFullYear() - 1);
          return latestActivity >= yearAgo;
        }
        case "Tümü":
        default:
          return true;
      }
    });
  }, [goals, timeFilter]);

  // İstatistikleri hesapla (filtrelenmiş hedeflere göre)
  const stats = useMemo(() => {
    const completed = filteredGoals.filter(g => g.status === "done").length;
    const active = filteredGoals.filter(g => g.status === "active").length;
    const totalGoals = filteredGoals.length;
    const successRate = totalGoals > 0 ? Math.round((completed / totalGoals) * 100) : 0;
    
    // En yüksek seri
    const maxStreak = filteredGoals.reduce((max, g) => Math.max(max, g.streak || 0), 0);
    
    // Toplam adım sayısı
    const totalSteps = filteredGoals.reduce((sum, g) => sum + g.steps.length, 0);
    const completedSteps = filteredGoals.reduce((sum, g) => sum + g.steps.filter(s => s.done).length, 0);

    return { completed, active, totalGoals, successRate, maxStreak, totalSteps, completedSteps };
  }, [filteredGoals]);

  // Haftalık aktivite verisi
  const weeklyData = useMemo(() => {
    const days = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
    const today = new Date();
    const data: number[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      
      const dayActivity = goals.filter(g => 
        g.createdAt === dateStr || g.lastUpdatedAt === dateStr || g.completedAt === dateStr
      ).length;
      
      data.push(dayActivity);
    }

    const maxValue = Math.max(...data, 1);
    return { days, data, maxValue };
  }, [goals]);

  // Kategori performansı (filtrelenmiş hedeflere göre)
  const categoryPerformance = useMemo(() => {
    return GOAL_CATEGORIES.map(cat => {
      const catGoals = filteredGoals.filter(g => g.category === cat);
      const total = catGoals.length;
      const completed = catGoals.filter(g => g.status === "done").length;
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
      const activeCount = catGoals.filter(g => g.status === "active").length;
      
      return { category: cat, total, completed, percentage, activeCount };
    }).filter(c => c.total > 0);
  }, [filteredGoals]);

  // En başarılı hedef (filtrelenmiş hedeflere göre)
  const starGoal = useMemo(() => {
    if (filteredGoals.length === 0) return null;
    
    return filteredGoals.reduce((best, current) => {
      const currentScore = current.progressPct + (current.streak || 0) * 10;
      const bestScore = best.progressPct + (best.streak || 0) * 10;
      return currentScore > bestScore ? current : best;
    }, filteredGoals[0]);
  }, [filteredGoals]);

  // Başarı rozetleri
  const badges = useMemo(() => {
    const earnedBadges: { icon: string; title: string; earned: boolean; color: string }[] = [
      { 
        icon: "flame", 
        title: "7 Gün Serisi", 
        earned: stats.maxStreak >= 7,
        color: "#FF6B6B"
      },
      { 
        icon: "trophy", 
        title: "İlk Hedef", 
        earned: stats.completed >= 1,
        color: "#F1C40F"
      },
      { 
        icon: "star", 
        title: "5 Hedef", 
        earned: stats.completed >= 5,
        color: "#9B59B6"
      },
      { 
        icon: "rocket", 
        title: "30 Gün", 
        earned: stats.maxStreak >= 30,
        color: "#4ECDC4"
      },
    ];
    return earnedBadges;
  }, [stats]);

  const handleShare = async () => {
    setShowShareModal(true);
  };

  const handleShareText = async () => {
    setShowShareModal(false);
    try {
      await Share.share({
        message: `🎯 Hedef Takip Raporum\n\n✅ Tamamlanan: ${stats.completed} hedef\n🔥 En Yüksek Seri: ${stats.maxStreak} gün\n📊 Başarı Oranı: %${stats.successRate}\n📈 Devam Eden: ${stats.active} hedef\n✨ Toplam Adım: ${stats.completedSteps}/${stats.totalSteps}\n\n#HedefTakip #Motivasyon`,
      });
    } catch (error) {
      console.log(error);
    }
  };

  const handleShareAsImage = async () => {
    try {
      if (shareCardRef.current?.capture) {
        const uri = await shareCardRef.current.capture();
        
        // Paylaşım mümkün mü kontrol et
        const isAvailable = await Sharing.isAvailableAsync();
        
        if (isAvailable) {
          setShowShareModal(false);
          await Sharing.shareAsync(uri, {
            mimeType: "image/png",
            dialogTitle: "Raporumu Paylaş",
          });
        } else {
          Alert.alert("Hata", "Paylaşım bu cihazda desteklenmiyor.");
        }
      }
    } catch (error) {
      console.log("Share error:", error);
      Alert.alert("Hata", "Görsel paylaşılırken bir hata oluştu.");
    }
  };

  // Çizgi grafik path'i oluştur
  const createLinePath = () => {
    const chartWidth = width - 80;
    const chartHeight = 120;
    const points = weeklyData.data.map((value, index) => {
      const x = (index / 6) * chartWidth + 20;
      const y = chartHeight - (value / weeklyData.maxValue) * chartHeight + 20;
      return { x, y };
    });

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const cp1x = points[i - 1].x + (points[i].x - points[i - 1].x) / 3;
      const cp1y = points[i - 1].y;
      const cp2x = points[i].x - (points[i].x - points[i - 1].x) / 3;
      const cp2y = points[i].y;
      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i].x} ${points[i].y}`;
    }

    return { path, points };
  };

  const { path: linePath, points: linePoints } = createLinePath();

  return (
    <View style={[s.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={s.header}>
        <View style={{ width: 40 }} />
        <ThemedText style={{ fontSize: 18, fontWeight: "600" }}>Raporlar</ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Time Filter - Genişliğe yayılmış */}
        <View style={s.filterRow}>
          {(["Haftalık", "Aylık", "Yıllık", "Tümü"] as TimeFilter[]).map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                s.filterChip,
                timeFilter === filter && { backgroundColor: colors.primary },
              ]}
              onPress={() => setTimeFilter(filter)}
            >
              <ThemedText
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: timeFilter === filter ? "#fff" : colors.textSecondary,
                }}
              >
                {filter}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>

        {/* Genel Başarı Kartı */}
        <View style={[s.successCard, { backgroundColor: colors.primary }]}>
          <View style={s.successIcon}>
            <Ionicons name="trophy" size={28} color={colors.primary} />
          </View>
          <ThemedText style={{ fontSize: 48, fontWeight: "700", color: "#fff", marginTop: 12 }}>
            {stats.successRate}%
          </ThemedText>
          <ThemedText style={{ fontSize: 16, color: "rgba(255,255,255,0.8)", marginTop: 4 }}>
            Genel Başarı Oranı
          </ThemedText>
          <View style={s.successBadge}>
            <Ionicons name="sparkles" size={14} color={colors.primary} />
            <ThemedText style={{ fontSize: 12, color: colors.primary, marginLeft: 4, fontWeight: "600" }}>
              {stats.successRate >= 80 ? "Bu hafta harika gidiyorsun!" : 
               stats.successRate >= 50 ? "İyi gidiyorsun, devam et!" : 
               "Hedeflerine odaklan!"}
            </ThemedText>
          </View>
        </View>

        {/* İstatistikler */}
        <ThemedText style={s.sectionTitle}>İstatistikler</ThemedText>
        <View style={s.statsGrid}>
          <View style={[s.statCard, { backgroundColor: colors.surface }]}>
            <View style={[s.statIcon, { backgroundColor: "#22c55e20" }]}>
              <Ionicons name="checkmark-circle" size={20} color="#22c55e" />
            </View>
            <ThemedText style={{ fontSize: 11, color: "#22c55e", marginLeft: "auto" }}>
              +{stats.completed > 0 ? Math.round((stats.completed / Math.max(stats.totalGoals, 1)) * 100) : 0}%
            </ThemedText>
            <ThemedText style={{ fontSize: 28, fontWeight: "700", marginTop: 8 }}>
              {stats.completed}
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 12 }}>TAMAMLANAN</ThemedText>
          </View>

          <View style={[s.statCard, { backgroundColor: colors.surface }]}>
            <View style={[s.statIcon, { backgroundColor: colors.primary + "20" }]}>
              <Ionicons name="pulse" size={20} color={colors.primary} />
            </View>
            <ThemedText style={{ fontSize: 28, fontWeight: "700", marginTop: 8 }}>
              {stats.active}
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 12 }}>DEVAM EDEN</ThemedText>
          </View>

          <View style={[s.statCard, { backgroundColor: colors.surface }]}>
            <View style={[s.statIcon, { backgroundColor: "#FF6B6B20" }]}>
              <Ionicons name="flame" size={20} color="#FF6B6B" />
            </View>
            <ThemedText style={{ fontSize: 28, fontWeight: "700", marginTop: 8 }}>
              {stats.maxStreak} Gün
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 12 }}>SERİ</ThemedText>
          </View>

          <View style={[s.statCard, { backgroundColor: colors.surface }]}>
            <View style={[s.statIcon, { backgroundColor: "#9B59B620" }]}>
              <Ionicons name="time" size={20} color="#9B59B6" />
            </View>
            <ThemedText style={{ fontSize: 28, fontWeight: "700", marginTop: 8 }}>
              {stats.completedSteps}
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 12 }}>ADIM</ThemedText>
          </View>
        </View>

        {/* İlerleme Trendi Grafiği */}
        <View style={[s.chartCard, { backgroundColor: colors.surface }]}>
          <View style={s.chartHeader}>
            <View>
              <ThemedText color="secondary" style={{ fontSize: 12 }}>İlerleme Trendi</ThemedText>
              <ThemedText style={{ fontSize: 18, fontWeight: "600", marginTop: 2 }}>Son 7 Gün</ThemedText>
            </View>
            <View style={s.trendBadge}>
              <Ionicons name="trending-up" size={14} color="#22c55e" />
              <ThemedText style={{ fontSize: 12, color: "#22c55e", marginLeft: 4 }}>
                +{weeklyData.data.reduce((a, b) => a + b, 0) > 0 ? "12" : "0"}%
              </ThemedText>
            </View>
          </View>

          {/* SVG Grafik */}
          <View style={s.chartContainer}>
            <Svg width={width - 40} height={160}>
              <Defs>
                <LinearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.3" />
                  <Stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
                </LinearGradient>
              </Defs>
              
              {/* Çizgi */}
              <Path
                d={linePath}
                stroke={colors.primary}
                strokeWidth={3}
                fill="none"
              />
              
              {/* Noktalar */}
              {linePoints.map((point, index) => (
                <Circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r={index === linePoints.length - 1 ? 8 : 4}
                  fill={index === linePoints.length - 1 ? colors.primary : colors.surface}
                  stroke={colors.primary}
                  strokeWidth={2}
                />
              ))}
            </Svg>

            {/* Son değer balonu */}
            <View style={[s.tooltipBubble, { 
              left: linePoints[linePoints.length - 1]?.x - 25 || 0,
              top: (linePoints[linePoints.length - 1]?.y || 0) - 40,
              backgroundColor: colors.primary,
            }]}>
              <ThemedText style={{ fontSize: 12, fontWeight: "700", color: "#fff" }}>
                {weeklyData.data[weeklyData.data.length - 1] || 0}
              </ThemedText>
            </View>
          </View>

          {/* Gün isimleri */}
          <View style={s.chartLabels}>
            {weeklyData.days.map((day, index) => (
              <ThemedText key={day} color="secondary" style={{ fontSize: 11 }}>
                {day}
              </ThemedText>
            ))}
          </View>
        </View>

        {/* Kategori Performansı */}
        <ThemedText style={s.sectionTitle}>Kategori Performansı</ThemedText>
        <View style={[s.categoryCard, { backgroundColor: colors.surface }]}>
          {categoryPerformance.length === 0 ? (
            <ThemedText color="secondary" style={{ textAlign: "center", paddingVertical: 20 }}>
              Henüz hedef eklenmemiş
            </ThemedText>
          ) : (
            categoryPerformance.map((cat, index) => (
              <View key={cat.category} style={[s.categoryRow, index > 0 && { marginTop: 16 }]}>
                <View style={[s.categoryIcon, { backgroundColor: CATEGORY_COLORS[cat.category] + "20" }]}>
                  <Ionicons name={CATEGORY_ICONS[cat.category]} size={18} color={CATEGORY_COLORS[cat.category]} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <ThemedText style={{ fontWeight: "600" }}>{cat.category}</ThemedText>
                    <ThemedText style={{ fontWeight: "600" }}>{cat.percentage}%</ThemedText>
                  </View>
                  <ThemedText color="secondary" style={{ fontSize: 12, marginTop: 2 }}>
                    {cat.activeCount} aktif hedef
                  </ThemedText>
                  <View style={[s.progressBarBg, { marginTop: 8 }]}>
                    <View 
                      style={[
                        s.progressBarFill, 
                        { width: `${cat.percentage}%`, backgroundColor: CATEGORY_COLORS[cat.category] }
                      ]} 
                    />
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Başarı Rozetleri */}
        <ThemedText style={s.sectionTitle}>Başarı Rozetleri</ThemedText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.badgesRow}>
          {badges.map((badge, index) => (
            <View 
              key={index} 
              style={[
                s.badgeCard, 
                { backgroundColor: colors.surface },
                !badge.earned && { opacity: 0.4 }
              ]}
            >
              <View style={[s.badgeIcon, { backgroundColor: badge.color + "20" }]}>
                <Ionicons name={badge.icon as any} size={24} color={badge.color} />
              </View>
              <ThemedText style={{ fontSize: 12, fontWeight: "600", marginTop: 8, textAlign: "center" }}>
                {badge.title}
              </ThemedText>
              {badge.earned && (
                <Ionicons name="checkmark-circle" size={16} color="#22c55e" style={{ marginTop: 4 }} />
              )}
            </View>
          ))}
        </ScrollView>

        {/* Yıldız Hedef */}
        {starGoal && (
          <>
            <ThemedText style={s.sectionTitle}>Yıldız Hedefin</ThemedText>
            <View style={[s.starGoalCard, { backgroundColor: colors.surface, borderColor: "#F1C40F30" }]}>
              <View style={s.starBadge}>
                <Ionicons name="star" size={16} color="#F1C40F" />
              </View>
              <View style={{ flex: 1 }}>
                <ThemedText style={{ fontSize: 16, fontWeight: "600" }}>{starGoal.title}</ThemedText>
                <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 4 }}>
                  {starGoal.progressPct}% tamamlandı • {starGoal.streak || 0} gün seri
                </ThemedText>
              </View>
              <View style={[s.starProgress, { backgroundColor: CATEGORY_COLORS[starGoal.category] }]}>
                <ThemedText style={{ fontSize: 14, fontWeight: "700", color: "#fff" }}>
                  {starGoal.progressPct}%
                </ThemedText>
              </View>
            </View>
          </>
        )}

        {/* Raporu Paylaş */}
        <TouchableOpacity 
          style={[s.shareButton, { backgroundColor: colors.primary }]}
          onPress={handleShare}
        >
          <Ionicons name="share-outline" size={20} color="#fff" />
          <ThemedText style={{ color: "#fff", fontWeight: "600", marginLeft: 8 }}>
            Raporu Paylaş
          </ThemedText>
        </TouchableOpacity>

        <ThemedText color="secondary" style={{ textAlign: "center", fontSize: 12, marginTop: 12 }}>
          Tüm veriler günceldir
        </ThemedText>

        {/* Banner Reklam */}
        <View style={{ marginTop: 20 }}>
          <BannerAd />
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>

      {/* Paylaşım Modal */}
      <Modal visible={showShareModal} transparent animationType="fade" onRequestClose={() => setShowShareModal(false)}>
        <View style={s.shareModalBackdrop}>
          <Pressable style={s.shareModalOverlay} onPress={() => setShowShareModal(false)} />
          
          {/* Paylaşım Kartı - ViewShot ile sarmalandı */}
          <ViewShot 
            ref={shareCardRef} 
            options={{ format: "png", quality: 1 }}
            style={[s.shareCard, { backgroundColor: colors.surface }]}
          >
            {/* Kart Header */}
            <View style={s.shareCardHeader}>
              <View style={s.shareCardLogo}>
                <Ionicons name="rocket" size={24} color="#fff" />
              </View>
              <ThemedText style={{ fontSize: 18, fontWeight: "700", marginLeft: 12 }}>
                Hedef Takip
              </ThemedText>
            </View>

            {/* Başarı Özeti */}
            <View style={[s.shareCardSuccess, { backgroundColor: colors.primary }]}>
              <ThemedText style={{ fontSize: 42, fontWeight: "700", color: "#fff" }}>
                %{stats.successRate}
              </ThemedText>
              <ThemedText style={{ fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 4 }}>
                Genel Başarı Oranı
              </ThemedText>
            </View>

            {/* İstatistik Grid */}
            <View style={s.shareCardStats}>
              <View style={s.shareCardStatItem}>
                <Ionicons name="checkmark-circle" size={20} color="#22c55e" />
                <ThemedText style={{ fontSize: 20, fontWeight: "700", marginTop: 4 }}>{stats.completed}</ThemedText>
                <ThemedText color="secondary" style={{ fontSize: 11 }}>Tamamlanan</ThemedText>
              </View>
              <View style={s.shareCardStatItem}>
                <Ionicons name="flame" size={20} color="#FF6B6B" />
                <ThemedText style={{ fontSize: 20, fontWeight: "700", marginTop: 4 }}>{stats.maxStreak}</ThemedText>
                <ThemedText color="secondary" style={{ fontSize: 11 }}>Gün Seri</ThemedText>
              </View>
              <View style={s.shareCardStatItem}>
                <Ionicons name="pulse" size={20} color={colors.primary} />
                <ThemedText style={{ fontSize: 20, fontWeight: "700", marginTop: 4 }}>{stats.active}</ThemedText>
                <ThemedText color="secondary" style={{ fontSize: 11 }}>Aktif</ThemedText>
              </View>
            </View>

            {/* Tarih */}
            <ThemedText color="secondary" style={{ fontSize: 11, textAlign: "center", marginTop: 12 }}>
              {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
            </ThemedText>
          </ViewShot>

          {/* Paylaş Butonları - ViewShot dışında */}
          <View style={[s.shareActionsContainer, { backgroundColor: colors.surface }]}>
            <ThemedText style={{ fontSize: 14, fontWeight: "600", marginBottom: 16, textAlign: "center" }}>
              Görsel Olarak Paylaş
            </ThemedText>
            <View style={s.shareCardActions}>
              <TouchableOpacity 
                style={[s.shareActionBtn, { backgroundColor: "#25D366" }]}
                onPress={handleShareAsImage}
              >
                <Ionicons name="logo-whatsapp" size={22} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={[s.shareActionBtn, { backgroundColor: "#E4405F" }]}
                onPress={handleShareAsImage}
              >
                <Ionicons name="logo-instagram" size={22} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={[s.shareActionBtn, { backgroundColor: "#1DA1F2" }]}
                onPress={handleShareAsImage}
              >
                <Ionicons name="logo-twitter" size={22} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={[s.shareActionBtn, { backgroundColor: colors.primary }]}
                onPress={handleShareAsImage}
              >
                <Ionicons name="share-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            
            {/* Metin olarak paylaş seçeneği */}
            <TouchableOpacity 
              style={s.textShareBtn}
              onPress={handleShareText}
            >
              <Ionicons name="document-text-outline" size={18} color={colors.textSecondary} />
              <ThemedText color="secondary" style={{ fontSize: 13, marginLeft: 8 }}>
                Metin olarak paylaş
              </ThemedText>
            </TouchableOpacity>

            {/* Kapat butonu */}
            <TouchableOpacity 
              style={s.closeModalBtn}
              onPress={() => setShowShareModal(false)}
            >
              <ThemedText color="secondary" style={{ fontSize: 14 }}>Kapat</ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 20,
    justifyContent: "space-between",
  },
  filterChip: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  successCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  successBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    marginHorizontal: 20,
    marginTop: 28,
    marginBottom: 14,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    gap: 12,
  },
  statCard: {
    width: (width - 52) / 2,
    borderRadius: 20,
    padding: 16,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  chartCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    marginTop: 20,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#22c55e20",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  chartContainer: {
    marginTop: 20,
    position: "relative",
  },
  tooltipBubble: {
    position: "absolute",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  chartLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginTop: 8,
  },
  categoryCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  badgesRow: {
    paddingHorizontal: 20,
    gap: 12,
  },
  badgeCard: {
    width: 100,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  starGoalCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
  },
  starBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1C40F20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  starProgress: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  shareButton: {
    marginHorizontal: 20,
    marginTop: 28,
    height: 54,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  shareModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  shareModalOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  shareCard: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
  },
  shareCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  shareCardLogo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#137fec",
    alignItems: "center",
    justifyContent: "center",
  },
  shareCardSuccess: {
    width: "100%",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },
  shareCardStats: {
    flexDirection: "row",
    marginTop: 20,
    gap: 16,
  },
  shareCardStatItem: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  shareCardActions: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
  },
  shareActionBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  shareActionsContainer: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 20,
    marginTop: 16,
  },
  textShareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  closeModalBtn: {
    alignItems: "center",
    paddingVertical: 12,
    marginTop: 8,
  },
});
