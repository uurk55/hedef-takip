# Hedef Takip — iOS hazırlığı

- Expo SDK 54 / React Native 0.81.5. Mevcut Expo owner: uurk55 ve project ID: 3eacd811-13bf-44a8-8831-2e9bd5648c82.
- iOS bundle identifier: `com.hedeftakip.app` (mevcut projede aynı; Apple hesabında kullanılabilirliği ayrıca doğrulanmalı).
- Mevcut sürüm: 1.0.2; iOS 1. İlk iOS mağaza başlığı önerisi: **Hedef Takip: Planlayıcı**. Android paket adı ve versionCode değişmedi.
- Test, iOS için Google'ın resmî örnek uygulama/reklam birimlerini kullanır. Üretimde bağımsız iOS AdMob kimlikleri gereklidir. Android kimlikleri veya test kimlikleri üretim kontrolünden geçemez.
- iOS üretiminde EEA/UK ve desteklenen bölgeler için UMP onayı reklam isteğinden önce, reklamlar yalnızca kişiselleştirilmemiş olarak istenir. Gizlilik tercihleri gerektiğinde Ayarlar'dan değiştirilebilir. SDK'nın nihai App Store gizlilik etiketi, hedef yaş ve reklam politikaları imzalı arşivle doğrulanmalı; bu dosya yasal beyan değildir.
- Mevcut ikon RGB/alfa kanalsız 1024×1024 iOS dosyası olarak ayrıldı. iOS çentik ve alt gösterge boşlukları, yeni hedef formu için düzenlendi.
- Apple Developer hesabı etkinleşince gerçek cihaz imzalama, App Store Connect kaydı, iOS hedef yaş, ülke, destek URL'si, erişilebilir gizlilik politikası ve mağaza görsellerini doğrula. WidgetKit uzantısı henüz yok; mevcut yerel bildirimleri test et.

## Derleme sırası

```bash
npm ci
node scripts/test-ios-config.js
npx tsc --noEmit
npx expo prebuild --platform ios --no-install --clean
npx expo export --platform ios
```

Apple hesabı etkinleşmeden de iOS simulator profiliyle yerel/uzak simülatör derlemesi mümkündür. Hesap sahibi gerekli Expo/GitHub erişimlerine ayrıca izin vermelidir. Bu hazırlık bir native imzalı paket veya fiziksel cihaz testi değildir.

```bash
npx eas-cli build --platform ios --profile ios-simulator
# Kayıtlı fiziksel iPhone'a imzalı ad hoc test:
npx eas-cli build --platform ios --profile ios-device-preview
# TestFlight'a yüklenebilir imzalı sadece test reklamı içeren paket:
npx eas-cli build --platform ios --profile ios-testflight
```

Gerçek iOS AdMob uygulama, banner ve ödüllü reklam birimlerini ayrı oluştur. Expo üretim çevresinde `HEDEF_IOS_ADMOB_APP_ID`, `HEDEF_IOS_ADMOB_BANNER_ID`, `HEDEF_IOS_ADMOB_REWARDED_ID` değerlerini doğrula. `npx eas-cli build --platform ios --profile ios-production` profilinde değişkenler eksik/Android/demo ise işlem durur.

Apple imzalı build ve TestFlight kullanıcı testi yapılmadan üretime gönderme. Cihazda ilk açılış, hedef ekle/düzenle, uygulamayı kapatıp yeniden açınca hedeflerin korunması, hatırlatıcılar, rapor paylaşımı, çentik/home bar, gizlilik seçenekleri, test banner/ödüllü reklamları dene. İmzalı App Store arşivindeki SDK gizlilik manifestlerini, veri toplama etiketlerini ve mevcut web gizlilik metninin iOS uygunluğunu doğrula.
