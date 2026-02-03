// src/utils/notifications.ts
import * as Notifications from "expo-notifications";

// Bildirim ayarları
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Bildirim izni al
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  // Expo Go'da basit izin kontrolü
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Bildirim izni verilmedi");
    return null;
  }

  // Expo Go'da token almaya çalışma, sadece izin yeterli
  return "local-notifications-enabled";
}

// Günlük hatırlatıcı bildirimi planla
export async function scheduleDailyReminder(
  goalTitle: string,
  streak: number,
  hour = 20,
  minute = 0
) {
  // Mevcut hatırlatıcıları iptal et
  await Notifications.cancelAllScheduledNotificationsAsync();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Hedefini Güncelle! 🎯",
      body: `Hey, bugün "${goalTitle}" için bir adım atmadın! Serini korumak için acele et.`,
      data: { type: "daily_reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// Hedef bazlı hatırlatıcı planla
export async function scheduleGoalReminder(
  goalId: string,
  goalTitle: string,
  dueDate: string | null,
  enabled: boolean,
  hour: number,
  minute: number
): Promise<void> {
  // Bu hedefin mevcut bildirimlerini iptal et
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
  for (const notification of scheduledNotifications) {
    if (notification.content.data?.goalId === goalId) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
  }

  if (!enabled) return;

  // Bildirim izni kontrol et
  const permission = await registerForPushNotificationsAsync();
  if (!permission) return;

  if (dueDate) {
    // Bitiş tarihi VAR - Son 3 gün bildirim gönder
    const endDate = new Date(dueDate);
    endDate.setHours(hour, minute, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daysUntilDue = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    // Son 3 gün için bildirimler planla
    const reminderMessages = [
      `"${goalTitle}" hedefine 3 gün kaldı! Bugün neler yaptın? 💪`,
      `"${goalTitle}" hedefine 2 gün kaldı! Son sprint zamanı! 🏃`,
      `"${goalTitle}" hedefine son gün! Bitirmek için harekete geç! 🎯`,
    ];

    for (let i = 3; i >= 1; i--) {
      const notificationDate = new Date(endDate);
      notificationDate.setDate(notificationDate.getDate() - i);
      notificationDate.setHours(hour, minute, 0, 0);

      // Sadece gelecekteki tarihleri planla
      if (notificationDate > new Date()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Hedefine Az Kaldı! ⏰",
            body: reminderMessages[3 - i],
            data: { type: "goal_reminder", goalId },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: notificationDate,
          },
        });
      }
    }
  } else {
    // Bitiş tarihi YOK - Her gün seçilen saatte hatırlat
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Günlük Hatırlatma 📋",
        body: `"${goalTitle}" hedefini bugün güncellemeyi unutma!`,
        data: { type: "goal_reminder", goalId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  }
}

// Tüm hedef hatırlatıcılarını iptal et
export async function cancelGoalReminders(goalId: string): Promise<void> {
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
  for (const notification of scheduledNotifications) {
    if (notification.content.data?.goalId === goalId) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
  }
}

// Seri uyarısı bildirimi
export async function scheduleStreakWarning(goalTitle: string, streak: number) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Dikkat! ⚠️",
      body: `${streak} günlük serin bozulmak üzere! "${goalTitle}" hedefini hemen güncellemeyi unutma.`,
      data: { type: "streak_warning" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 18,
      minute: 0,
    },
  });
}

// Motivasyon sözü bildirimi planla
export async function scheduleMotivationQuote() {
  const quotes = getMotivationQuotes();
  const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Günün Sözü 💪",
      body: randomQuote,
      data: { type: "motivation" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 9,
      minute: 0,
    },
  });
}

// Tüm bildirimleri iptal et
export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// Test bildirimi gönder (hemen)
export async function sendTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Test Bildirimi 🔔",
      body: "Bildirimler çalışıyor! Hedeflerine odaklan.",
      data: { type: "test" },
    },
    trigger: null, // Hemen gönder
  });
}

export async function sendLevelUpNotification(level: number, title: string) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Seviye ${level} 🎉`,
      body: `Tebrikler, artık "${title}" unvanına sahipsin. Böyle devam et!`,
      data: { type: "level_up", level, title },
    },
    trigger: null,
  });
}

// Motivasyon sözleri listesi
export function getMotivationQuotes(): string[] {
  return [
    "Başarı, her gün tekrarlanan küçük çabaların toplamıdır.",
    "Bugün yapabileceğin şeyi yarına bırakma.",
    "Her uzman bir zamanlar acemiydi.",
    "Başlamak için harika olmak zorunda değilsin, ama harika olmak için başlamalısın.",
    "Küçük adımlar büyük değişimlere yol açar.",
    "Disiplin, motivasyonun bittiği yerde başlar.",
    "Hedeflerine odaklan, engellere değil.",
    "Bugün zor, yarın daha zor, ama ertesi gün güneşli.",
    "Başarısızlık, başarının ön koşuludur.",
    "Kendine inan, yarı yolu zaten geçtin.",
    "Her gün %1 daha iyi ol.",
    "Hayal et, planla, uygula.",
    "Konfor alanının dışında büyüme başlar.",
    "Tutarlılık, yetenekten daha önemlidir.",
    "Bugün ektiğin tohumlar, yarının meyvelerini verir.",
    "Başarı bir yolculuktur, varış noktası değil.",
    "Zorluklar seni güçlendirir.",
    "Vazgeçme, en zor anın hemen ardından başarı gelir.",
    "Kendini geliştirmek için asla geç değil.",
    "Hedefsiz bir gemi hiçbir limana ulaşamaz.",
  ];
}

// Günün sözünü al (her gün aynı söz) - isimle kişiselleştirilebilir
export function getDailyQuote(userName?: string): string {
  const quotes = getMotivationQuotes();
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
  );
  const quote = quotes[dayOfYear % quotes.length];
  
  // İsim varsa kişiselleştir
  if (userName && userName.trim()) {
    return `${userName}, ${quote.charAt(0).toLowerCase()}${quote.slice(1)}`;
  }
  return quote;
}
