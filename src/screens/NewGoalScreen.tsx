// src/screens/NewGoalScreen.tsx
import { useMemo, useState, useEffect } from "react";
import type { ComponentProps } from "react";
import { View, Pressable, TextInput, ScrollView, Switch, Modal, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";

import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "../ui/ThemedText";
import { styles } from "./newGoal.styles";
import { useGoals } from "../store/goalsStore";
import type { GoalCategory } from "../store/goalsStore";
import { GOAL_TEMPLATES, getTemplateById, getTemplatesByCategory, GoalTemplate } from "../data/goalTemplates";
import type { RootStackParamList } from "../navigation/AppNavigator";
import { scheduleGoalReminder, registerForPushNotificationsAsync } from "../utils/notifications";

function SegmentedChip({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  active: boolean;
  onPress: () => void;
}) {
  const { tokens } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.segChip,
        active
          ? { backgroundColor: tokens.colors.primary }
          : {
              backgroundColor: tokens.colors.surface.dark,
              borderColor: "rgba(255,255,255,0.10)",
              borderWidth: 1,
            },
      ]}
    >
      <Ionicons
        name={icon}
        size={18}
        color={active ? "white" : tokens.colors.text.secondary}
      />
      <ThemedText
        variant="caption"
        style={{ color: active ? "white" : tokens.colors.text.secondary }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

function FieldLabel({ children }: { children: string }) {
  return (
    <ThemedText variant="subtitle" style={{ fontSize: 18, marginTop: 18 }}>
      {children}
    </ThemedText>
  );
}

function CardRow({
  icon,
  title,
  rightText,
  rightNode,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  rightText?: string;
  rightNode?: React.ReactNode;
  onPress?: () => void;
}) {
  const { tokens } = useTheme();

  const content = (
    <View style={styles.row}>
      <View
        style={[
          styles.rowIcon,
          { backgroundColor: "rgba(255,255,255,0.06)" },
        ]}
      >
        <Ionicons name={icon} size={18} color={tokens.colors.primary} />
      </View>

      <ThemedText variant="subtitle" style={{ flex: 1 }}>
        {title}
      </ThemedText>

      {rightText ? (
        <ThemedText variant="body" color="secondary">
          {rightText}
        </ThemedText>
      ) : null}

      {rightNode ?? (
        <Ionicons
          name="chevron-forward"
          size={18}
          color="rgba(255,255,255,0.35)"
        />
      )}
    </View>
  );

  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function NewGoalScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, "NewGoal">>();
  const { tokens } = useTheme();

  const { addGoal } = useGoals();

  // Route params
  const templateId = route.params?.templateId;
  const showTemplatesInitially = route.params?.showTemplates;

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState<GoalCategory>("Sağlık");
  const [reminder, setReminder] = useState(false);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  
  // Adım yönetimi
  const [useAutoSteps, setUseAutoSteps] = useState(true);
  const [customSteps, setCustomSteps] = useState<string[]>([]);
  const [newStepInput, setNewStepInput] = useState("");
  
  // Modal states
  const [showDateModal, setShowDateModal] = useState(false);
  const [showStepModal, setShowStepModal] = useState(false);
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [showTemplateModal, setShowTemplateModal] = useState(showTemplatesInitially || false);
  const [selectedTemplateCategory, setSelectedTemplateCategory] = useState<GoalCategory | "Tümü">("Tümü");
  const [showReminderTimeModal, setShowReminderTimeModal] = useState(false);
  const [reminderTimeInput, setReminderTimeInput] = useState("20:00");

  // Şablondan yükle
  useEffect(() => {
    if (templateId) {
      const template = getTemplateById(templateId);
      if (template) {
        setTitle(template.title);
        setDesc(template.description);
        setCategory(template.category);
        setCustomSteps(template.steps);
        setUseAutoSteps(false);
        // Bitiş tarihini ayarla
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + template.duration);
        setDueDate(endDate.toISOString().split("T")[0]);
      }
    }
  }, [templateId]);

  const categories = useMemo(
    () =>
      [
        { key: "Sağlık" as const, icon: "heart" as const },
        { key: "Kariyer" as const, icon: "briefcase" as const },
        { key: "Kişisel" as const, icon: "person" as const },
        { key: "Finans" as const, icon: "wallet-outline" as const },
      ] as const,
    []
  );

  const canSubmit = title.trim().length > 0;

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Seçilmedi";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "Geçersiz tarih";
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const formatTime = (hour: number, minute: number) => {
    const h = hour.toString().padStart(2, "0");
    const m = minute.toString().padStart(2, "0");
    return `${h}:${m}`;
  };

  const handleDateSelect = (days: number | null) => {
    if (days === null) {
      setDueDate(null);
      setShowDateModal(false);
    } else if (days === -1) {
      // Özel tarih seçimi
      setShowCustomDatePicker(true);
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() + days);
      setDueDate(targetDate.toISOString().split("T")[0]);
      setShowDateModal(false);
    }
  };

  const handleCustomDateSubmit = () => {
    if (customDate) {
      // GG.AA.YYYY formatını YYYY-MM-DD'ye çevir
      const dateRegex = /^(\d{2})\.(\d{2})\.(\d{4})$/;
      const match = customDate.match(dateRegex);
      
      if (match) {
        const [, day, month, year] = match;
        const isoDate = `${year}-${month}-${day}`;
        const testDate = new Date(isoDate);
        
        if (!isNaN(testDate.getTime())) {
          setDueDate(isoDate);
          setShowCustomDatePicker(false);
          setShowDateModal(false);
          setCustomDate("");
        } else {
          alert("Geçersiz tarih! Lütfen geçerli bir tarih girin.");
        }
      } else {
        alert("Lütfen GG.AA.YYYY formatında tarih girin (örn: 31.12.2026)");
      }
    }
  };

  const handleAddCustomStep = () => {
    if (newStepInput.trim()) {
      setCustomSteps([...customSteps, newStepInput.trim()]);
      setNewStepInput("");
      setShowStepModal(false);
    }
  };

  const handleRemoveStep = (index: number) => {
    setCustomSteps(customSteps.filter((_, i) => i !== index));
  };

  const getStepsForGoal = () => {
    if (useAutoSteps) {
      return [
        { id: `auto-1-${Date.now()}`, title: "İlk adımı belirle", done: false },
        { id: `auto-2-${Date.now()}`, title: "Bugün 10 dk ayır", done: false },
        { id: `auto-3-${Date.now()}`, title: "Takip etmeye başla", done: false },
      ];
    } else {
      return customSteps.map((step, idx) => ({
        id: `custom-${idx}-${Date.now()}`,
        title: step,
        done: false,
      }));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View
        style={[styles.screen, { backgroundColor: tokens.colors.background.dark }, Platform.OS === "ios" && { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
            <ThemedText variant="body" style={{ color: tokens.colors.primary }}>
              İptal
            </ThemedText>
          </Pressable>

          <ThemedText variant="subtitle" style={{ fontSize: 18 }}>
            Yeni Hedef
          </ThemedText>

          <View style={{ width: 48 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        {/* Şablondan Seç Butonu */}
        <TouchableOpacity
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: tokens.colors.primary + "15",
            borderRadius: 12,
            paddingVertical: 14,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: tokens.colors.primary + "30",
            borderStyle: "dashed",
          }}
          onPress={() => setShowTemplateModal(true)}
        >
          <Ionicons name="flash" size={20} color={tokens.colors.primary} />
          <ThemedText style={{ color: tokens.colors.primary, fontWeight: "600", marginLeft: 8 }}>
            Hazır Şablondan Seç
          </ThemedText>
        </TouchableOpacity>

        {/* Title - Daha kompakt */}
        <ThemedText variant="title" style={{ fontSize: 32, lineHeight: 38, fontWeight: "700" }}>
          Hedefini Belirle
        </ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: 8, fontSize: 15 }}>
          Kendine meydan oku ve ilerlemeni takip et.
        </ThemedText>

        {/* Hedef Başlığı - Görsel iyileştirme */}
        <FieldLabel>Hedef Başlığı</FieldLabel>
        <View style={{ position: "relative" }}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Örn: Günde 2 litre su iç"
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={[
              styles.input,
              {
                backgroundColor: tokens.colors.surface.dark,
                borderColor: title ? tokens.colors.primary + "50" : "rgba(255,255,255,0.10)",
                borderWidth: title ? 2 : 1,
                color: tokens.colors.text.primary,
                fontFamily: "Inter",
                fontSize: 16,
              },
            ]}
            returnKeyType="next"
          />
          {title && (
            <View style={{ position: "absolute", right: 16, top: 18 }}>
              <Ionicons name="checkmark-circle" size={22} color={tokens.colors.primary} />
            </View>
          )}
        </View>

        {/* Açıklama - Görsel iyileştirme */}
        <FieldLabel>Açıklama (İsteğe bağlı)</FieldLabel>
        <TextInput
          value={desc}
          onChangeText={setDesc}
          placeholder="Bu hedef senin için neden önemli?"
          placeholderTextColor="rgba(255,255,255,0.35)"
          multiline
          style={[
            styles.textarea,
            {
              backgroundColor: tokens.colors.surface.dark,
              borderColor: desc ? tokens.colors.primary + "30" : "rgba(255,255,255,0.10)",
              borderWidth: desc ? 2 : 1,
              color: tokens.colors.text.primary,
              fontFamily: "Inter",
              fontSize: 15,
            },
          ]}
        />

        {/* Kategori - Görsel iyileştirme */}
        <FieldLabel>Kategori</FieldLabel>
        <View style={styles.segmentRow}>
          {categories.map((c) => (
            <SegmentedChip
              key={c.key}
              label={c.key}
              icon={c.icon}
              active={category === c.key}
              onPress={() => setCategory(c.key)}
            />
          ))}
        </View>

        {/* Adımlar */}
        <FieldLabel>Adımlar</FieldLabel>
        <View
          style={[
            styles.card,
            {
              backgroundColor: tokens.colors.surface.dark,
              borderColor: "rgba(255,255,255,0.10)",
            },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.rowIcon,
                { backgroundColor: "rgba(255,255,255,0.06)" },
              ]}
            >
              <Ionicons
                name="list"
                size={18}
                color={tokens.colors.primary}
              />
            </View>

            <ThemedText variant="subtitle" style={{ flex: 1 }}>
              Otomatik Adımlar
            </ThemedText>

            <Switch
              value={useAutoSteps}
              onValueChange={setUseAutoSteps}
              trackColor={{
                false: "rgba(255,255,255,0.20)",
                true: tokens.colors.primary,
              }}
              thumbColor={"white"}
            />
          </View>

          {!useAutoSteps && (
            <>
              <View style={styles.rowDivider} />
              
              {customSteps.map((step, idx) => (
                <View key={idx}>
                  <View style={styles.row}>
                    <Ionicons name="checkmark-circle-outline" size={20} color={tokens.colors.text.secondary} />
                    <ThemedText variant="body" style={{ flex: 1, marginLeft: 12 }}>
                      {step}
                    </ThemedText>
                    <TouchableOpacity onPress={() => handleRemoveStep(idx)}>
                      <Ionicons name="close-circle" size={20} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                  {idx < customSteps.length - 1 && <View style={styles.rowDivider} />}
                </View>
              ))}

              <View style={styles.rowDivider} />
              
              <Pressable onPress={() => setShowStepModal(true)} style={styles.row}>
                <Ionicons name="add-circle-outline" size={20} color={tokens.colors.primary} />
                <ThemedText variant="body" style={{ color: tokens.colors.primary, marginLeft: 12 }}>
                  Adım Ekle
                </ThemedText>
              </Pressable>
            </>
          )}
        </View>

        {/* Zamanlama kartı */}
        <FieldLabel>Zamanlama</FieldLabel>
        <View
          style={[
            styles.card,
            {
              backgroundColor: tokens.colors.surface.dark,
              borderColor: "rgba(255,255,255,0.10)",
            },
          ]}
        >
          <Pressable onPress={() => setShowDateModal(true)} style={styles.row}>
            <View
              style={[
                styles.rowIcon,
                { backgroundColor: dueDate ? tokens.colors.primary + "20" : "rgba(255,255,255,0.06)" },
              ]}
            >
              <Ionicons 
                name="calendar" 
                size={18} 
                color={dueDate ? tokens.colors.primary : tokens.colors.text.secondary} 
              />
            </View>

            <View style={{ flex: 1 }}>
              <ThemedText variant="subtitle">Bitiş Tarihi</ThemedText>
              <ThemedText 
                variant="body" 
                color="secondary" 
                style={{ fontSize: 13, marginTop: 2 }}
              >
                {formatDate(dueDate)}
              </ThemedText>
            </View>

            <Ionicons
              name="chevron-forward"
              size={18}
              color="rgba(255,255,255,0.35)"
            />
          </Pressable>

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <View
              style={[
                styles.rowIcon,
                { backgroundColor: "rgba(255,255,255,0.06)" },
              ]}
            >
              <Ionicons
                name="notifications"
                size={18}
                color={tokens.colors.status.warning}
              />
            </View>

            <ThemedText variant="subtitle" style={{ flex: 1 }}>
              Hatırlatıcı
            </ThemedText>

            <Switch
              value={reminder}
              onValueChange={async (value) => {
                if (value) {
                  // İzin kontrolü yap
                  const permission = await registerForPushNotificationsAsync();
                  if (!permission) {
                    Alert.alert(
                      "Bildirim İzni Gerekli",
                      "Hatırlatıcıları kullanabilmek için bildirim iznini açmanız gerekiyor. Ayarlardan izin verebilirsiniz.",
                      [{ text: "Tamam" }]
                    );
                    return;
                  }
                }
                setReminder(value);
              }}
              trackColor={{
                false: "rgba(255,255,255,0.20)",
                true: tokens.colors.primary,
              }}
              thumbColor={"white"}
            />
          </View>

          {reminder && (
            <Pressable
              style={[styles.row, { marginTop: 8 }]}
              onPress={() => {
                setReminderTimeInput(formatTime(reminderHour, reminderMinute));
                setShowReminderTimeModal(true);
              }}
            >
              <View
                style={[
                  styles.rowIcon,
                  { backgroundColor: "rgba(255,255,255,0.06)" },
                ]}
              >
                <Ionicons
                  name="time"
                  size={18}
                  color={tokens.colors.primary}
                />
              </View>

              <ThemedText variant="subtitle" style={{ flex: 1 }}>
                Bildirim Saati
              </ThemedText>

              <ThemedText variant="body" color="secondary" style={{ marginRight: 8 }}>
                {formatTime(reminderHour, reminderMinute)}
              </ThemedText>

              <Ionicons
                name="chevron-forward"
                size={18}
                color="rgba(255,255,255,0.35)"
              />
            </Pressable>
          )}
        </View>

        {/* Bottom CTA - Görsel iyileştirme */}
        <Pressable
          disabled={!canSubmit}
          style={[
            styles.cta,
            {
              backgroundColor: canSubmit
                ? tokens.colors.primary
                : "rgba(255,255,255,0.12)",
              shadowColor: canSubmit ? tokens.colors.primary : "transparent",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: canSubmit ? 8 : 0,
            },
          ]}
          onPress={async () => {
            if (!canSubmit) return;

            // Hatırlatıcı açıksa izin kontrolü yap
            if (reminder) {
              const permission = await registerForPushNotificationsAsync();
              if (!permission) {
                Alert.alert(
                  "Bildirim İzni Gerekli",
                  "Hatırlatıcıları kullanabilmek için bildirim iznini açmanız gerekiyor.",
                  [{ text: "Tamam" }]
                );
                return;
              }
            }

            const goalId = addGoal({
              title: title.trim(),
              description: desc.trim() ? desc.trim() : undefined,
              category,
              progressPct: 0,
              status: "active",
              dueDate: dueDate ?? undefined,
              steps: getStepsForGoal(),
              createdAt: new Date().toISOString().split('T')[0],
              lastUpdatedAt: new Date().toISOString().split('T')[0],
              streak: 0,
            });

            if (reminder) {
              await scheduleGoalReminder(goalId, title.trim(), dueDate, true, reminderHour, reminderMinute);
              const timeLabel = formatTime(reminderHour, reminderMinute);
              Alert.alert(
                "Hatırlatıcı Ayarlandı! 🔔",
                dueDate
                  ? `Bitiş tarihinden 3 gün önce her gün saat ${timeLabel}'de hatırlatmalar başlayacak.`
                  : `Her gün saat ${timeLabel}'de hatırlatma alacaksın.`,
                [{ text: "Tamam" }]
              );
            }

            navigation.goBack();
          }}
        >
          <Ionicons name="rocket" size={22} color={canSubmit ? "white" : "rgba(255,255,255,0.35)"} />
          <ThemedText variant="subtitle" style={{ color: canSubmit ? "white" : "rgba(255,255,255,0.35)", fontSize: 17, fontWeight: "700" }}>
            Hedefi Oluştur
          </ThemedText>
        </Pressable>
      </ScrollView>

      {/* Tarih Seçim Modal */}
      <Modal visible={showDateModal} transparent animationType="fade" onRequestClose={() => setShowDateModal(false)}>
        <View style={{ 
          flex: 1, 
          backgroundColor: "rgba(0,0,0,0.7)", 
          justifyContent: "flex-end",
        }}>
          <Pressable 
            style={{ flex: 1 }} 
            onPress={() => setShowDateModal(false)}
          />
          <View style={{ 
            borderTopLeftRadius: 24, 
            borderTopRightRadius: 24, 
            padding: 24, 
            backgroundColor: tokens.colors.surface.dark,
            paddingBottom: 40,
          }}>
            {/* Header */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <ThemedText variant="subtitle" style={{ fontSize: 20, fontWeight: "700" }}>
                Bitiş Tarihi Seç
              </ThemedText>
              <TouchableOpacity onPress={() => setShowDateModal(false)}>
                <Ionicons name="close" size={24} color={tokens.colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {/* Hızlı Seçenekler */}
            <View style={{ gap: 12 }}>
              <TouchableOpacity 
                style={{ 
                  flexDirection: "row", 
                  alignItems: "center", 
                  backgroundColor: "rgba(255,255,255,0.05)",
                  padding: 16,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.08)",
                }}
                onPress={() => handleDateSelect(0)}
              >
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 12, 
                  backgroundColor: tokens.colors.primary + "20",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  <Ionicons name="today" size={20} color={tokens.colors.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <ThemedText style={{ fontSize: 16, fontWeight: "600" }}>Bugün</ThemedText>
                  <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 2 }}>
                    {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={tokens.colors.text.secondary} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={{ 
                  flexDirection: "row", 
                  alignItems: "center", 
                  backgroundColor: "rgba(255,255,255,0.05)",
                  padding: 16,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.08)",
                }}
                onPress={() => handleDateSelect(7)}
              >
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 12, 
                  backgroundColor: "#22c55e20",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  <Ionicons name="calendar" size={20} color="#22c55e" />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <ThemedText style={{ fontSize: 16, fontWeight: "600" }}>1 Hafta Sonra</ThemedText>
                  <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 2 }}>
                    7 gün
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={tokens.colors.text.secondary} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={{ 
                  flexDirection: "row", 
                  alignItems: "center", 
                  backgroundColor: "rgba(255,255,255,0.05)",
                  padding: 16,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.08)",
                }}
                onPress={() => handleDateSelect(30)}
              >
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 12, 
                  backgroundColor: "#fbbf2420",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  <Ionicons name="calendar" size={20} color="#fbbf24" />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <ThemedText style={{ fontSize: 16, fontWeight: "600" }}>1 Ay Sonra</ThemedText>
                  <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 2 }}>
                    30 gün
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={tokens.colors.text.secondary} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={{ 
                  flexDirection: "row", 
                  alignItems: "center", 
                  backgroundColor: "rgba(255,255,255,0.05)",
                  padding: 16,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.08)",
                }}
                onPress={() => handleDateSelect(90)}
              >
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 12, 
                  backgroundColor: "#9B59B620",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  <Ionicons name="calendar" size={20} color="#9B59B6" />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <ThemedText style={{ fontSize: 16, fontWeight: "600" }}>3 Ay Sonra</ThemedText>
                  <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 2 }}>
                    90 gün
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={tokens.colors.text.secondary} />
              </TouchableOpacity>

              {/* Özel Tarih */}
              <TouchableOpacity 
                style={{ 
                  flexDirection: "row", 
                  alignItems: "center", 
                  backgroundColor: tokens.colors.primary + "15",
                  padding: 16,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: tokens.colors.primary + "30",
                }}
                onPress={() => handleDateSelect(-1)}
              >
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 12, 
                  backgroundColor: tokens.colors.primary + "30",
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  <Ionicons name="calendar-outline" size={20} color={tokens.colors.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <ThemedText style={{ fontSize: 16, fontWeight: "600" }}>Özel Tarih Seç</ThemedText>
                  <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 2 }}>
                    İstediğin tarihi belirle
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={tokens.colors.primary} />
              </TouchableOpacity>

              {/* Tarih Seçme */}
              <TouchableOpacity 
                style={{ 
                  flexDirection: "row", 
                  alignItems: "center", 
                  justifyContent: "center",
                  padding: 16,
                  borderRadius: 16,
                  marginTop: 8,
                }}
                onPress={() => handleDateSelect(null)}
              >
                <Ionicons name="close-circle-outline" size={20} color="#FF6B6B" />
                <ThemedText style={{ marginLeft: 8, color: "#FF6B6B", fontWeight: "600" }}>
                  Tarih Belirleme
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Özel Tarih Seçici Modal */}
      <Modal
        visible={showCustomDatePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCustomDatePicker(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 0}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.7)",
              justifyContent: "flex-end",
            }}
          >
            <Pressable
              style={{ flex: 1 }}
              onPress={() => {
                setShowCustomDatePicker(false);
                setCustomDate("");
              }}
            />
            <View
              style={{
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 24,
                backgroundColor: tokens.colors.surface.dark,
                paddingBottom: 40,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 20,
                }}
              >
                <ThemedText variant="subtitle" style={{ fontSize: 20, fontWeight: "700" }}>
                  Özel Tarih
                </ThemedText>
                <TouchableOpacity
                  onPress={() => {
                    setShowCustomDatePicker(false);
                    setCustomDate("");
                  }}
                >
                  <Ionicons name="close" size={24} color={tokens.colors.text.secondary} />
                </TouchableOpacity>
              </View>

              <View
                style={{
                  backgroundColor: tokens.colors.primary + "15",
                  padding: 16,
                  borderRadius: 16,
                  marginBottom: 16,
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <Ionicons name="information-circle" size={20} color={tokens.colors.primary} />
                <ThemedText color="secondary" style={{ marginLeft: 10, flex: 1, fontSize: 13 }}>
                  Tarih formatı: GG.AA.YYYY{"\n"}Örnek: 31.12.2026
                </ThemedText>
              </View>

              <TextInput
                value={customDate}
                onChangeText={setCustomDate}
                placeholder="31.12.2026"
                placeholderTextColor="rgba(255,255,255,0.35)"
                style={{
                  backgroundColor: tokens.colors.background.dark,
                  borderColor: customDate ? tokens.colors.primary : "rgba(255,255,255,0.15)",
                  borderWidth: 2,
                  color: tokens.colors.text.primary,
                  fontFamily: "Inter",
                  height: 56,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  fontSize: 18,
                  fontWeight: "600",
                  textAlign: "center",
                  marginBottom: 16,
                }}
                keyboardType="numeric"
                autoFocus
                maxLength={10}
              />

              {customDate && (
                <View
                  style={{
                    backgroundColor: "rgba(255,255,255,0.05)",
                    padding: 12,
                    borderRadius: 12,
                    marginBottom: 16,
                  }}
                >
                  <ThemedText color="secondary" style={{ fontSize: 13 }}>
                    Önizleme: {formatDate(customDate)}
                  </ThemedText>
                </View>
              )}

              <View style={{ flexDirection: "row", gap: 12 }}>
                <TouchableOpacity
                  onPress={() => {
                    setShowCustomDatePicker(false);
                    setCustomDate("");
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 16,
                    borderRadius: 16,
                    backgroundColor: "rgba(255,255,255,0.08)",
                    alignItems: "center",
                  }}
                >
                  <ThemedText color="secondary" style={{ fontWeight: "600" }}>
                    İptal
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleCustomDateSubmit}
                  disabled={!customDate}
                  style={{
                    flex: 1,
                    paddingVertical: 16,
                    borderRadius: 16,
                    backgroundColor: customDate ? tokens.colors.primary : "rgba(255,255,255,0.12)",
                    alignItems: "center",
                  }}
                >
                  <ThemedText
                    style={{
                      color: customDate ? "white" : "rgba(255,255,255,0.35)",
                      fontWeight: "600",
                    }}
                  >
                    Tamam
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showReminderTimeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReminderTimeModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 0}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.7)",
              justifyContent: "flex-end",
            }}
          >
            <Pressable
              style={{ flex: 1 }}
              onPress={() => setShowReminderTimeModal(false)}
            />
            <View
              style={{
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 24,
                backgroundColor: tokens.colors.surface.dark,
                paddingBottom: 40,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 20,
                }}
              >
                <ThemedText variant="subtitle" style={{ fontSize: 20, fontWeight: "700" }}>
                  Bildirim Saatini Seç
                </ThemedText>
                <TouchableOpacity onPress={() => setShowReminderTimeModal(false)}>
                  <Ionicons name="close" size={24} color={tokens.colors.text.secondary} />
                </TouchableOpacity>
              </View>

              <ThemedText color="secondary" style={{ fontSize: 13, marginBottom: 8 }}>
                Saat formatı: SS:DD  (örn: 21:30)
              </ThemedText>

              <TextInput
                value={reminderTimeInput}
                onChangeText={setReminderTimeInput}
                placeholder="21:30"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="numeric"
                maxLength={5}
                style={{
                  backgroundColor: tokens.colors.background.dark,
                  borderColor: "rgba(255,255,255,0.15)",
                  borderWidth: 2,
                  color: tokens.colors.text.primary,
                  fontFamily: "Inter",
                  height: 56,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  fontSize: 18,
                  fontWeight: "600",
                  textAlign: "center",
                  marginBottom: 16,
                }}
              />

              <TouchableOpacity
                onPress={() => {
                  const match = reminderTimeInput.match(/^(\d{1,2}):(\d{2})$/);
                  if (!match) {
                    Alert.alert("Geçersiz saat", "Lütfen SS:DD formatında bir saat gir.");
                    return;
                  }
                  const h = parseInt(match[1], 10);
                  const m = parseInt(match[2], 10);
                  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
                    Alert.alert("Geçersiz saat", "Saat 00-23, dakika 00-59 arasında olmalı.");
                    return;
                  }
                  setReminderHour(h);
                  setReminderMinute(m);
                  setShowReminderTimeModal(false);
                }}
                style={{
                  paddingVertical: 14,
                  borderRadius: 16,
                  backgroundColor: tokens.colors.primary,
                  alignItems: "center",
                }}
              >
                <ThemedText style={{ color: "white", fontWeight: "600" }}>
                  Onayla
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Adım Ekleme Modal */}
      <Modal visible={showStepModal} transparent animationType="fade" onRequestClose={() => setShowStepModal(false)}>
        <Pressable 
          style={{ 
            flex: 1, 
            backgroundColor: "rgba(0,0,0,0.6)", 
            justifyContent: "center", 
            paddingHorizontal: 20 
          }} 
          onPress={() => setShowStepModal(false)}
        >
          <View style={{ borderRadius: 20, padding: 20, backgroundColor: tokens.colors.surface.dark }}>
            <ThemedText variant="subtitle" style={{ fontSize: 18, marginBottom: 16 }}>
              Yeni Adım Ekle
            </ThemedText>

            <TextInput
              value={newStepInput}
              onChangeText={setNewStepInput}
              placeholder="Adım başlığı..."
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={[
                styles.input,
                {
                  backgroundColor: tokens.colors.background.dark,
                  borderColor: "rgba(255,255,255,0.10)",
                  color: tokens.colors.text.primary,
                  fontFamily: "Inter",
                  marginBottom: 16,
                },
              ]}
              autoFocus
            />

            <View style={{ flexDirection: "row", gap: 12, justifyContent: "flex-end" }}>
              <TouchableOpacity 
                onPress={() => setShowStepModal(false)}
                style={{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 }}
              >
                <ThemedText color="secondary">İptal</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={handleAddCustomStep}
                style={{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, backgroundColor: tokens.colors.primary }}
              >
                <ThemedText style={{ color: "white" }}>Ekle</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Şablon Seçim Modal */}
      <Modal visible={showTemplateModal} animationType="slide" transparent onRequestClose={() => setShowTemplateModal(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}>
          <Pressable style={{ flex: 0.1 }} onPress={() => setShowTemplateModal(false)} />
          <View style={{ 
            flex: 0.9, 
            backgroundColor: tokens.colors.background.dark, 
            borderTopLeftRadius: 24, 
            borderTopRightRadius: 24,
            paddingTop: 16,
          }}>
            {/* Handle */}
            <View style={{ alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: 40, height: 4, backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 2 }} />
            </View>

            {/* Header */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, marginBottom: 16 }}>
              <ThemedText style={{ fontSize: 22, fontWeight: "700" }}>Hazır Şablonlar</ThemedText>
              <TouchableOpacity onPress={() => setShowTemplateModal(false)}>
                <Ionicons name="close" size={24} color={tokens.colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {/* Kategori Filtreleri */}
            <View style={{ paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" }}>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 4 }}
              >
                {(["Tümü", "Sağlık", "Kariyer", "Kişisel", "Finans"] as const).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={{
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      borderRadius: 20,
                      backgroundColor: selectedTemplateCategory === cat ? tokens.colors.primary : "rgba(255,255,255,0.08)",
                      borderWidth: 1,
                      borderColor: selectedTemplateCategory === cat ? tokens.colors.primary : "rgba(255,255,255,0.1)",
                    }}
                    onPress={() => setSelectedTemplateCategory(cat)}
                  >
                    <ThemedText style={{ 
                      color: selectedTemplateCategory === cat ? "#fff" : tokens.colors.text.secondary,
                      fontWeight: "600",
                      fontSize: 14,
                    }}>
                      {cat}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Şablon Listesi */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }}>
              {(selectedTemplateCategory === "Tümü" 
                ? GOAL_TEMPLATES 
                : getTemplatesByCategory(selectedTemplateCategory as GoalCategory)
              ).map((template) => (
                <TouchableOpacity
                  key={template.id}
                  style={{
                    backgroundColor: tokens.colors.surface.dark,
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: template.color + "30",
                    minHeight: 80,
                  }}
                  onPress={() => {
                    setTitle(template.title);
                    setDesc(template.description);
                    setCategory(template.category);
                    setCustomSteps(template.steps);
                    setUseAutoSteps(false);
                    const endDate = new Date();
                    endDate.setDate(endDate.getDate() + template.duration);
                    setDueDate(endDate.toISOString().split("T")[0]);
                    setShowTemplateModal(false);
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      backgroundColor: template.color + "20",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 14,
                      flexShrink: 0,
                    }}>
                      <Ionicons name={template.icon as any} size={24} color={template.color} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4, flexWrap: "wrap" }}>
                        <ThemedText style={{ fontSize: 15, fontWeight: "600", flexShrink: 1, flexWrap: "wrap" }}>
                          {template.title}
                        </ThemedText>
                        {template.popular && (
                          <View style={{ backgroundColor: "#F1C40F20", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginLeft: 8 }}>
                            <ThemedText style={{ fontSize: 10, color: "#F1C40F", fontWeight: "600" }}>POPÜLER</ThemedText>
                          </View>
                        )}
                      </View>
                      <ThemedText color="secondary" style={{ fontSize: 12, marginBottom: 8, flexWrap: "wrap" }}>
                        {template.description}
                      </ThemedText>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                          <Ionicons name="time-outline" size={14} color={tokens.colors.text.secondary} />
                          <ThemedText color="secondary" style={{ fontSize: 12, marginLeft: 4 }}>
                            {template.duration} gün
                          </ThemedText>
                        </View>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                          <Ionicons name="list-outline" size={14} color={tokens.colors.text.secondary} />
                          <ThemedText color="secondary" style={{ fontSize: 12, marginLeft: 4 }}>
                            {template.steps.length} adım
                          </ThemedText>
                        </View>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={tokens.colors.text.secondary} style={{ marginLeft: 8 }} />
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
    </KeyboardAvoidingView>
  );
}
