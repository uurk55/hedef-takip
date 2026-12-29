import { telemetryAvailable, useTelemetryPreferences, changeTelemetryPreference } from "../utils/telemetry";
// src/screens/SettingsScreen.tsx
import React, { useState } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  Linking,
  TextInput,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "../ui/ThemedText";
import { useSettings } from "../store/settingsStore";
import { useGoals } from "../store/goalsStore";
import { BannerAd } from "../ui/BannerAd";
import { useAdsPrivacyRequired, showAdsPrivacyOptions } from "../utils/iosAdsConsent";
import { initializeAds, invalidateIosRewardedAd } from "../utils/admob";

const APP_VERSION = "1.0.0";
const BUILD_NUMBER = "1";

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const telemetry = useTelemetryPreferences();
  const adsPrivacyRequired = useAdsPrivacyRequired();
  const { tokens } = useTheme();
  const { settings, updateSettings, resetAllData, updateUserName, updateDailyReminderTime } = useSettings();
  const { clearAllGoals, userProgress, getLevelTitle, getLevelIcon, getXPForNextLevel, getCurrentLevelXP } = useGoals();
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(settings.userName);
  const [showReminderTimeModal, setShowReminderTimeModal] = useState(false);
  const [tempReminderHour, setTempReminderHour] = useState(settings.dailyReminderHour);
  const [tempReminderMinute, setTempReminderMinute] = useState(settings.dailyReminderMinute);

  const colors = {
    background: tokens.colors.background.dark,
    surface: tokens.colors.surface.dark,
    border: tokens.colors.border.surface,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
    primary: tokens.colors.primary,
  };

  const formatTime = (hour: number, minute: number) => {
    const h = hour.toString().padStart(2, "0");
    const m = minute.toString().padStart(2, "0");
    return `${h}:${m}`;
  };

  // Seviye progress hesapla
  const xpForNextLevel = getXPForNextLevel();
  const currentLevelXP = getCurrentLevelXP();
  const levelProgress = xpForNextLevel > 0 ? (currentLevelXP / xpForNextLevel) * 100 : 0;

  const handleResetData = () => {
    Alert.alert(
      "Tüm Verileri Sıfırla",
      "Bu işlem tüm hedeflerinizi, ilerlemelerinizi ve ayarlarınızı kalıcı olarak silecektir. Bu işlem geri alınamaz!",
      [
        { text: "İptal", style: "cancel" },
        {
          text: "Sıfırla",
          style: "destructive",
          onPress: async () => {
            await resetAllData();
            clearAllGoals();
            Alert.alert("Başarılı", "Tüm veriler sıfırlandı.");
          },
        },
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      "Hedef Takip v" + APP_VERSION,
      "Hedef Takip, kişisel hedeflerinizi belirlemenize, takip etmenize ve başarıya ulaşmanıza yardımcı olan bir mobil uygulamadır.\n\n" +
      "Özellikler:\n" +
      "• Hedef oluşturma ve takip\n" +
      "• Günlük seri takibi\n" +
      "• İlerleme raporları\n" +
      "• Bildirim hatırlatıcıları\n" +
      "• Seviye ve XP sistemi\n" +
      "• Ödüllü reklamlar\n\n" +
      "© 2026 Hedef Takip. Tüm hakları saklıdır.",
      [{ text: "Tamam" }]
    );
  };

  const handlePrivacy = () => {
    if (telemetryAvailable) {
      Alert.alert("Gizlilik Politikası","Hedef adları, açıklamaları ve kişisel ilerleme cihazda saklanır. İsterseniz genel kullanım olayları ve teknik tanı bilgileri Firebase'e iletilebilir. Her iki tercih varsayılan kapalıdır ve bağımsız olarak değiştirilebilir. Firebase teknik kurulum tanımlayıcıları kullanabilir. AdMob reklamları ayrıdır.",[
        {text:"Google Gizlilik Politikası",onPress:()=>{void Linking.openURL("https://policies.google.com/privacy");}},
        {text:"Tamam"},
      ]);
      return;
    }
    if (Platform.OS === "ios") {
      Alert.alert("Gizlilik Politikası", "Hedefler, ilerleme ve ayarlar cihazınızda saklanır; geliştiricinin sunucusuna gönderilmez. Google AdMob, reklam sunmak ve ölçmek için cihaz ve reklam etkileşim bilgilerini kendi gizlilik politikasına göre işleyebilir. Reklamlar kişiselleştirilmemiş olarak istenir. Gerektiğinde reklam gizlilik tercihlerinizi ayarlardan değiştirebilirsiniz.", [
        { text: "Google Gizlilik Politikası", onPress: () => { void Linking.openURL("https://policies.google.com/privacy"); } },
        { text: "Tamam" },
      ]);
      return;
    }
    Alert.alert(
      "Gizlilik Politikası",
      "Gizlilik Politikası\n\n" +
      "Son Güncelleme: Ocak 2026\n\n" +
      "1. Veri Toplama\n" +
      "Hedef Takip uygulaması, yalnızca uygulamanın işlevselliği için gerekli olan verileri toplar. Hedefleriniz, ilerlemeniz ve ayarlarınız cihazınızda yerel olarak saklanır.\n\n" +
      "2. Veri Güvenliği\n" +
      "Verileriniz cihazınızda güvenli bir şekilde saklanır. Hiçbir veri sunucularımıza gönderilmez.\n\n" +
      "3. Reklamlar\n" +
      "Uygulama, Google AdMob üzerinden reklamlar gösterir. Reklam hizmeti sağlayıcıları, size daha alakalı reklamlar sunmak için belirli bilgileri toplayabilir. Daha fazla bilgi için Google'ın gizlilik politikasını inceleyebilirsiniz.\n\n" +
      "4. Üçüncü Taraf Paylaşımı\n" +
      "Kişisel verileriniz hiçbir koşulda üçüncü taraflarla paylaşılmaz veya satılmaz.",
      [{ text: "Tamam" }]
    );
  };

  return (
    <View style={[s.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={s.header}>
        <ThemedText style={{ fontSize: 28, fontWeight: "700", textAlign: "center" }}>Ayarlar</ThemedText>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Üst Banner Reklam */}
        <View style={{ marginHorizontal: 20, marginBottom: 20 }}>
          <BannerAd />
        </View>

        {/* İsim Kartı - Her zaman göster */}
        <View style={[s.nameCard, { backgroundColor: colors.surface }]}>
          <View style={s.nameHeader}>
            <View style={[s.nameIconContainer, { backgroundColor: "rgba(147, 51, 234, 0.2)" }]}>
              <Ionicons name="person" size={24} color="#9333ea" />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <ThemedText color="secondary" style={{ fontSize: 12 }}>Merhaba,</ThemedText>
              {isEditingName ? (
                <TextInput
                  value={tempName}
                  onChangeText={setTempName}
                  placeholder="İsmini gir..."
                  placeholderTextColor={colors.textSecondary}
                  style={{
                    fontSize: 20,
                    fontWeight: "700",
                    color: colors.text,
                    paddingVertical: 4,
                    borderBottomWidth: 2,
                    borderBottomColor: colors.primary,
                  }}
                  autoFocus
                  onBlur={() => {
                    if (tempName.trim()) {
                      updateUserName(tempName.trim());
                    }
                    setIsEditingName(false);
                  }}
                  onSubmitEditing={() => {
                    if (tempName.trim()) {
                      updateUserName(tempName.trim());
                    }
                    setIsEditingName(false);
                  }}
                />
              ) : (
                <ThemedText style={{ fontSize: 20, fontWeight: "700" }}>
                  {settings.userName || "İsmini ekle"}
                </ThemedText>
              )}
            </View>
            <TouchableOpacity 
              onPress={() => {
                setTempName(settings.userName);
                setIsEditingName(true);
              }}
              style={{ padding: 8 }}
            >
              <Ionicons name="pencil" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* SEVİYE VE XP */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 20, marginTop: 28, marginBottom: 10 }}>
          <ThemedText color="secondary" style={{ fontSize: 12, fontWeight: "600", letterSpacing: 0.5 }}>
            SEVİYE VE XP
          </ThemedText>
          <TouchableOpacity
            onPress={() => {
              Alert.alert(
                "Seviye ve XP Sistemi",
                "🎯 Hedef Takip'te yaptığın her aktivite sana XP (deneyim puanı) kazandırır!\n\n" +
                "📊 XP Kazanma Yolları:\n" +
                "• Adım tamamla: +10 XP\n" +
                "• Hedef tamamla: +100 XP\n" +
                "• Günlük giriş: +20 XP\n\n" +
                "⭐ Seviye Atlama:\n" +
                "Yeterli XP topladığında seviye atlarsın! Her seviye yeni bir unvan getirir.\n\n" +
                "🏆 Unvanlar:\n" +
                "Seviye 1-4: Başlangıç\n" +
                "Seviye 5-9: Gelişen\n" +
                "Seviye 10-19: Deneyimli\n" +
                "Seviye 20-29: Uzman\n" +
                "Seviye 30+: Efsane\n\n" +
                "Hedeflerini tamamlayarak seviye atla ve unvanını yükselt! 🚀",
                [{ text: "Anladım" }]
              );
            }}
            style={{ padding: 4 }}
          >
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <View style={[s.levelCard, { backgroundColor: colors.surface }]}>
          <View style={s.levelHeader}>
            <View style={[s.levelIconContainer, { backgroundColor: "#F1C40F20" }]}>
              <Ionicons name={getLevelIcon() as any} size={28} color="#F1C40F" />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <ThemedText style={{ fontSize: 18, fontWeight: "700" }}>
                  Seviye {userProgress.level}
                </ThemedText>
                <View style={[s.titleBadge, { backgroundColor: colors.primary + "20" }]}>
                  <ThemedText style={{ fontSize: 12, color: colors.primary, fontWeight: "600" }}>
                    {getLevelTitle()}
                  </ThemedText>
                </View>
              </View>
              <ThemedText color="secondary" style={{ fontSize: 13, marginTop: 2 }}>
                Toplam {userProgress.totalXP} XP
              </ThemedText>
            </View>
          </View>
          
          {/* Progress Bar */}
          <View style={s.levelProgressContainer}>
            <View style={s.levelProgressBg}>
              <View style={[s.levelProgressFill, { width: `${Math.min(levelProgress, 100)}%` }]} />
            </View>
            <View style={s.levelProgressLabels}>
              <ThemedText color="secondary" style={{ fontSize: 11 }}>
                {currentLevelXP} XP
              </ThemedText>
              <ThemedText color="secondary" style={{ fontSize: 11 }}>
                {xpForNextLevel} XP
              </ThemedText>
            </View>
          </View>

          {/* XP Kazanma Bilgisi */}
          <View style={s.xpInfoRow}>
            <View style={s.xpInfoItem}>
              <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
              <ThemedText color="secondary" style={{ fontSize: 11, marginLeft: 4 }}>
                Adım: +10 XP
              </ThemedText>
            </View>
            <View style={s.xpInfoItem}>
              <Ionicons name="trophy" size={16} color="#F1C40F" />
              <ThemedText color="secondary" style={{ fontSize: 11, marginLeft: 4 }}>
                Hedef: +100 XP
              </ThemedText>
            </View>
            <View style={s.xpInfoItem}>
              <Ionicons name="sunny" size={16} color="#60a5fa" />
              <ThemedText color="secondary" style={{ fontSize: 11, marginLeft: 4 }}>
                Giriş: +20 XP
              </ThemedText>
            </View>
          </View>
        </View>

        {/* BİLDİRİM TERCİHLERİ */}
        <ThemedText color="secondary" style={s.sectionTitle}>BİLDİRİM TERCİHLERİ</ThemedText>
        <View style={[s.settingsGroup, { backgroundColor: colors.surface }]}>
          <View style={s.settingRow}>
            <View style={[s.settingIcon, { backgroundColor: "#1a2e1a" }]}>
              <Ionicons name="notifications" size={18} color="#fbbf24" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ThemedText>Bildirimler</ThemedText>
              <ThemedText color="secondary" style={{ fontSize: 12, marginTop: 2 }}>
                {settings.dailyReminders ? "Bildirimler açık" : "Bildirimler kapalı"}
              </ThemedText>
            </View>
            <Switch
              value={settings.dailyReminders}
              onValueChange={(value) => updateSettings("dailyReminders", value)}
              trackColor={{ false: "#3e3e3e", true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
          
          <View style={[s.divider, { backgroundColor: colors.border }]} />
          
          <TouchableOpacity
            style={s.settingRow}
            onPress={() => {
              setTempReminderHour(settings.dailyReminderHour);
              setTempReminderMinute(settings.dailyReminderMinute);
              setShowReminderTimeModal(true);
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: "#1a2430" }]}>
              <Ionicons name="time" size={18} color="#60a5fa" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ThemedText>Hatırlatma Saati</ThemedText>
              <ThemedText color="secondary" style={{ fontSize: 12, marginTop: 2 }}>
                Her gün {formatTime(settings.dailyReminderHour, settings.dailyReminderMinute)} bildirim al
              </ThemedText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          
          <View style={[s.divider, { backgroundColor: colors.border }]} />
          
          <View style={s.settingRow}>
            <View style={[s.settingIcon, { backgroundColor: "#2e1a2e" }]}>
              <Ionicons name="sparkles" size={18} color="#f472b6" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <ThemedText>Motivasyon Sözleri</ThemedText>
              <ThemedText color="secondary" style={{ fontSize: 12, marginTop: 2 }}>
                Her sabah ilham verici bir söz al
              </ThemedText>
            </View>
            <Switch
              value={settings.motivationQuotes}
              onValueChange={(value) => updateSettings("motivationQuotes", value)}
              trackColor={{ false: "#3e3e3e", true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* UYGULAMA */}
        <ThemedText color="secondary" style={s.sectionTitle}>UYGULAMA</ThemedText>
        <View style={[s.settingsGroup, { backgroundColor: colors.surface }]}>
          <TouchableOpacity style={s.settingRow} onPress={handleAbout}>
            <View style={[s.settingIcon, { backgroundColor: "#1a1a2e" }]}>
              <Ionicons name="information-circle" size={18} color="#60a5fa" />
            </View>
            <ThemedText style={{ flex: 1, marginLeft: 12 }}>Uygulama Hakkında</ThemedText>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          
          <View style={[s.divider, { backgroundColor: colors.border }]} />
          
          <TouchableOpacity style={s.settingRow} onPress={handlePrivacy}>
            <View style={[s.settingIcon, { backgroundColor: "#1a2e2e" }]}>
              <Ionicons name="shield-checkmark" size={18} color="#34d399" />
            </View>
            <ThemedText style={{ flex: 1, marginLeft: 12 }}>Gizlilik Politikası</ThemedText>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          
          {Platform.OS === "ios" && adsPrivacyRequired && <>
            <View style={[s.divider, { backgroundColor: colors.border }]} />
            <TouchableOpacity style={s.settingRow} onPress={async () => {
              invalidateIosRewardedAd();
              const updated = await showAdsPrivacyOptions();
              if (updated) void initializeAds();
              else Alert.alert("Reklam gizliliği", "Tercihler değiştirilemedi. Reklamlar izin doğrulanana kadar gösterilmez.");
            }}>
              <View style={[s.settingIcon, { backgroundColor: "#1a2e2e" }]}>
                <Ionicons name="shield-checkmark" size={18} color="#34d399" />
              </View>
              <ThemedText style={{ flex: 1, marginLeft: 12 }}>Reklam Gizlilik Tercihleri</ThemedText>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </>}
          <View style={[s.divider, { backgroundColor: colors.border }]} />
          
          <View style={s.settingRow}>
            <View style={[s.settingIcon, { backgroundColor: "#2e2e1a" }]}>
              <ThemedText style={{ fontSize: 14, fontWeight: "700", color: "#fbbf24" }}>#</ThemedText>
            </View>
            <ThemedText style={{ flex: 1, marginLeft: 12 }}>Versiyon</ThemedText>
            <ThemedText color="secondary">v{APP_VERSION} ({BUILD_NUMBER})</ThemedText>
          </View>
        </View>

        {telemetryAvailable && <>
          <ThemedText color="secondary" style={s.sectionTitle}>İSTEĞE BAĞLI VERİ PAYLAŞIMI</ThemedText>
          <View style={[s.settingsGroup,{backgroundColor:colors.surface}]}>
            <View style={s.settingRow}>
              <View style={{flex:1,marginRight:12}}>
                <ThemedText>Kullanım istatistikleri</ThemedText>
                <ThemedText color="secondary" style={{fontSize:12}}>Yalnız kişisel içerik içermeyen genel işlem ve ekran olayları. Hedef metni gönderilmez.</ThemedText>
              </View>
              <Switch accessibilityLabel="Kullanım istatistikleri" disabled={!telemetry.ready||telemetry.busy} value={telemetry.analytics} onValueChange={v=>{void changeTelemetryPreference("analytics",v);}} />
            </View>
            <View style={[s.divider,{backgroundColor:colors.border}]} />
            <View style={s.settingRow}>
              <View style={{flex:1,marginRight:12}}>
                <ThemedText>Hata raporları</ThemedText>
                <ThemedText color="secondary" style={{fontSize:12}}>Uygulama çökmelerini ve teknik tanı bilgilerini paylaş.</ThemedText>
              </View>
              <Switch accessibilityLabel="Hata raporları" disabled={!telemetry.ready||telemetry.busy} value={telemetry.diagnostics} onValueChange={v=>{void changeTelemetryPreference("diagnostics",v);}} />
            </View>
            {telemetry.error&&<ThemedText color="secondary" style={{padding:12}}>Veri paylaşımı kapalı. Tercihler doğrulanamadı.</ThemedText>}
          </View>
        </>}

        {/* TEHLİKELİ BÖLGE */}
        <View style={[s.dangerGroup, { backgroundColor: colors.surface }]}>
          <TouchableOpacity style={s.settingRow} onPress={handleResetData}>
            <View style={[s.settingIcon, { backgroundColor: "#2e1a1a" }]}>
              <Ionicons name="trash" size={18} color="#ef4444" />
            </View>
            <ThemedText style={{ flex: 1, marginLeft: 12, color: "#ef4444" }}>
              Tüm Verileri Sıfırla
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Alt Banner Reklam */}
        <View style={{ marginHorizontal: 20, marginTop: 20 }}>
          <BannerAd />
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>

      <Modal
        visible={showReminderTimeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReminderTimeModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.7)",
            justifyContent: "flex-end",
          }}
        >
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowReminderTimeModal(false)}
          />
          <View
            style={{
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 24,
              backgroundColor: colors.surface,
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
              <ThemedText style={{ fontSize: 20, fontWeight: "700" }}>
                Günlük Bildirim Saati
              </ThemedText>
              <TouchableOpacity onPress={() => setShowReminderTimeModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <View style={{ flex: 1, alignItems: "center" }}>
                <ThemedText color="secondary" style={{ marginBottom: 8 }}>
                  Saat
                </ThemedText>
                <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
                  {Array.from({ length: 24 }).map((_, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => setTempReminderHour(index)}
                      style={{
                        width: 40,
                        paddingVertical: 6,
                        margin: 4,
                        borderRadius: 10,
                        backgroundColor:
                          tempReminderHour === index ? tokens.colors.primary : "rgba(255,255,255,0.08)",
                        alignItems: "center",
                      }}
                    >
                      <ThemedText
                        style={{
                          color: tempReminderHour === index ? "white" : colors.textSecondary,
                          fontSize: 13,
                        }}
                      >
                        {index.toString().padStart(2, "0")}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <View style={{ flex: 1, alignItems: "center" }}>
                <ThemedText color="secondary" style={{ marginBottom: 8 }}>
                  Dakika
                </ThemedText>
                <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
                  {Array.from({ length: 12 }).map((_, index) => {
                    const value = index * 5;
                    return (
                      <TouchableOpacity
                        key={value}
                        onPress={() => setTempReminderMinute(value)}
                        style={{
                          width: 40,
                          paddingVertical: 6,
                          margin: 4,
                          borderRadius: 10,
                          backgroundColor:
                            tempReminderMinute === value
                              ? tokens.colors.primary
                              : "rgba(255,255,255,0.08)",
                          alignItems: "center",
                        }}
                      >
                        <ThemedText
                          style={{
                            color: tempReminderMinute === value ? "white" : colors.textSecondary,
                            fontSize: 13,
                          }}
                        >
                          {value.toString().padStart(2, "0")}
                        </ThemedText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={async () => {
                await updateDailyReminderTime(tempReminderHour, tempReminderMinute);
                setShowReminderTimeModal(false);
              }}
              style={{
                marginTop: 8,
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
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
  },
  nameCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
  },
  nameHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  nameIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    marginHorizontal: 20,
    marginTop: 28,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  settingsGroup: {
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: 1,
    marginLeft: 64,
  },
  dangerGroup: {
    marginHorizontal: 20,
    marginTop: 28,
    borderRadius: 16,
    overflow: "hidden",
  },
  levelCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
  },
  levelHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  levelIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBadge: {
    marginLeft: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  levelProgressContainer: {
    marginTop: 20,
  },
  levelProgressBg: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 4,
    overflow: "hidden",
  },
  levelProgressFill: {
    height: "100%",
    backgroundColor: "#F1C40F",
    borderRadius: 4,
  },
  levelProgressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  xpInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  xpInfoItem: {
    flexDirection: "row",
    alignItems: "center",
  },
});

