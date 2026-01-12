// src/screens/SettingsScreen.tsx
import React from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  ActivityIndicator,
  Image,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "../ui/ThemedText";
import { useSettings } from "../store/settingsStore";
import { useGoals } from "../store/goalsStore";

const APP_VERSION = "1.0.0";
const BUILD_NUMBER = "1";

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const { user, isLoading, settings, signInWithGoogle, signOut, updateSettings, resetAllData } = useSettings();
  const { clearAllGoals, userProgress, getLevelTitle, getLevelIcon, getXPForNextLevel, getCurrentLevelXP } = useGoals();

  const colors = {
    background: tokens.colors.background.dark,
    surface: tokens.colors.surface.dark,
    border: tokens.colors.border.surface,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
    primary: tokens.colors.primary,
  };

  // Seviye progress hesapla
  const xpForNextLevel = getXPForNextLevel();
  const currentLevelXP = getCurrentLevelXP();
  const levelProgress = xpForNextLevel > 0 ? (currentLevelXP / xpForNextLevel) * 100 : 0;

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      // Hata zaten settingsStore'da handle ediliyor
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      "Çıkış Yap",
      "Çıkış yapmak istediğinize emin misiniz? Yerel verileriniz silinmeyecek.",
      [
        { text: "İptal", style: "cancel" },
        { 
          text: "Çıkış Yap", 
          style: "destructive",
          onPress: signOut 
        },
      ]
    );
  };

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
      "• Bulut yedekleme\n\n" +
      "© 2024 Hedef Takip. Tüm hakları saklıdır.",
      [{ text: "Tamam" }]
    );
  };

  const handlePrivacy = () => {
    Alert.alert(
      "Gizlilik Politikası",
      "Gizlilik Politikası\n\n" +
      "Son Güncelleme: Ocak 2024\n\n" +
      "1. Veri Toplama\n" +
      "Hedef Takip uygulaması, yalnızca uygulamanın işlevselliği için gerekli olan verileri toplar. Hedefleriniz, ilerlemeniz ve ayarlarınız cihazınızda yerel olarak saklanır.\n\n" +
      "2. Veri Güvenliği\n" +
      "Google ile giriş yaptığınızda, verileriniz şifreli olarak buluta yedeklenir ve yalnızca sizin erişiminize açıktır.\n\n" +
      "3. Üçüncü Taraf Paylaşımı\n" +
      "Kişisel verileriniz hiçbir koşulda üçüncü taraflarla paylaşılmaz veya satılmaz.\n\n" +
      "4. İletişim\n" +
      "Sorularınız için: destek@hedeftakip.com",
      [
        { text: "Tamam" },
        { 
          text: "E-posta Gönder", 
          onPress: () => Linking.openURL("mailto:destek@hedeftakip.com") 
        },
      ]
    );
  };

  return (
    <View style={[s.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={s.header}>
        <ThemedText style={{ fontSize: 28, fontWeight: "700" }}>Ayarlar</ThemedText>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profil Kartı */}
        {user ? (
          // Giriş yapılmış
          <View style={[s.profileCard, { backgroundColor: colors.surface }]}>
            <View style={s.profileImageContainer}>
              {user.photoUrl ? (
                <Image source={{ uri: user.photoUrl }} style={s.profileImage} />
              ) : (
                <View style={[s.profileImagePlaceholder, { backgroundColor: colors.primary }]}>
                  <ThemedText style={{ fontSize: 28, fontWeight: "700", color: "#fff" }}>
                    {user.name.charAt(0).toUpperCase()}
                  </ThemedText>
                </View>
              )}
              <View style={s.verifiedBadge}>
                <Ionicons name="checkmark" size={12} color="#fff" />
              </View>
            </View>
            
            <ThemedText style={{ fontSize: 20, fontWeight: "700", marginTop: 16 }}>
              {user.name}
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 14, marginTop: 4 }}>
              {user.email}
            </ThemedText>

            <View style={s.syncBadge}>
              <Ionicons name="cloud-done" size={16} color={colors.primary} />
              <ThemedText style={{ fontSize: 13, color: colors.primary, marginLeft: 6 }}>
                Verileriniz Google ile senkronize ediliyor
              </ThemedText>
            </View>

            <TouchableOpacity 
              style={[s.signOutButton, { backgroundColor: "rgba(255,255,255,0.08)" }]}
              onPress={handleSignOut}
            >
              <Ionicons name="log-out-outline" size={20} color={colors.text} />
              <ThemedText style={{ marginLeft: 8, fontWeight: "600" }}>Çıkış Yap</ThemedText>
            </TouchableOpacity>
          </View>
        ) : (
          // Giriş yapılmamış
          <View style={[s.profileCard, { backgroundColor: colors.surface }]}>
            <View style={[s.googleIconContainer, { backgroundColor: "rgba(255,255,255,0.1)" }]}>
              <Ionicons name="logo-google" size={32} color="#fff" />
            </View>
            
            <ThemedText style={{ fontSize: 18, fontWeight: "700", marginTop: 16 }}>
              Verilerini Buluta Yedekle
            </ThemedText>
            <ThemedText color="secondary" style={{ fontSize: 14, marginTop: 8, textAlign: "center", paddingHorizontal: 20 }}>
              Hesabını bağlayarak hedeflerini hiçbir zaman kaybetme.
            </ThemedText>

            <TouchableOpacity 
              style={[s.googleButton, { backgroundColor: colors.primary }]}
              onPress={handleGoogleSignIn}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="logo-google" size={20} color="#fff" />
                  <ThemedText style={{ color: "#fff", fontWeight: "600", marginLeft: 10, fontSize: 16 }}>
                    Google ile Giriş Yap
                  </ThemedText>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* SEVİYE VE XP */}
        <ThemedText color="secondary" style={s.sectionTitle}>SEVİYE VE XP</ThemedText>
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
              <ThemedText>Günlük Hatırlatıcılar</ThemedText>
              <ThemedText color="secondary" style={{ fontSize: 12, marginTop: 2 }}>
                Hedeflerini güncellemeyi unutma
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
          
          <View style={[s.divider, { backgroundColor: colors.border }]} />
          
          <View style={s.settingRow}>
            <View style={[s.settingIcon, { backgroundColor: "#2e2e1a" }]}>
              <ThemedText style={{ fontSize: 14, fontWeight: "700", color: "#fbbf24" }}>#</ThemedText>
            </View>
            <ThemedText style={{ flex: 1, marginLeft: 12 }}>Versiyon</ThemedText>
            <ThemedText color="secondary">v{APP_VERSION} ({BUILD_NUMBER})</ThemedText>
          </View>
        </View>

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

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  profileCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },
  profileImageContainer: {
    position: "relative",
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profileImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#1a1a1a",
  },
  syncBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(19, 127, 236, 0.15)",
  },
  signOutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: "100%",
  },
  googleIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 14,
    width: "100%",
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
