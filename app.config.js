// iOS preparations. Keep the current Android package, AdMob IDs and build profiles.
const SAMPLE_APP = 'ca-app-pub-3940256099942544~1458002511';
const SAMPLE_PUBLISHER = 'ca-app-pub-3940256099942544';
const ANDROID_UNITS = [
  'ca-app-pub-4029517329896897/3079310008',
  'ca-app-pub-4029517329896897/8642611961',
];
const validApp = /^ca-app-pub-\d{16}~\d+$/;
const validUnit = /^ca-app-pub-\d{16}\/\d+$/;
module.exports = ({ config }) => {
  const iosProduction = process.env.EAS_BUILD_PLATFORM !== 'android' &&
    (process.env.HEDEF_IOS_PRODUCTION === '1' ||
    (process.env.EAS_BUILD_PLATFORM === 'ios' && ['production','ios-production'].includes(process.env.EAS_BUILD_PROFILE)));
  const iosApp = iosProduction ? process.env.HEDEF_IOS_ADMOB_APP_ID : SAMPLE_APP;
  const banner = iosProduction ? process.env.HEDEF_IOS_ADMOB_BANNER_ID : '';
  const reward = iosProduction ? process.env.HEDEF_IOS_ADMOB_REWARDED_ID : '';
  const googlePlugin = config.plugins.find(p => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads');
  const ids = [iosApp, banner, reward];
  if (iosProduction && (!validApp.test(iosApp || '') || !validUnit.test(banner || '') ||
    !validUnit.test(reward || '') || banner === reward ||
    ids.some(id => id === googlePlugin[1].androidAppId || ANDROID_UNITS.includes(id) || id.startsWith(SAMPLE_PUBLISHER)))) {
    throw new Error('iOS production requires separate real iOS AdMob app, banner and rewarded identifiers; Android/demo IDs are not accepted.');
  }
  return {
    ...config,
    ios: {
      ...config.ios,
      icon: './assets/icon-ios.png',
      infoPlist: { ...config.ios?.infoPlist, CFBundleDisplayName: 'Hedef Takip' },
      // SDK54 dependencies also include their own privacy manifests. Aggregate the known
      // required-reason APIs; audit the final archive and Google SDK labels before submission.
      privacyManifests: {
        NSPrivacyAccessedAPITypes: [
          { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1','0A2A.1','3B52.1'] },
          { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
          { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
          { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1','85F4.1'] },
        ],
      },
    },
    plugins: config.plugins.map(p => Array.isArray(p) && p[0] === 'react-native-google-mobile-ads'
      ? [p[0], { ...p[1], iosAppId: iosApp, ...(iosProduction ? { delayAppMeasurementInit: true } : {}) }]
      : p),
    extra: { ...config.extra, iosTestAds: !iosProduction, iosAdMobBannerId: banner, iosAdMobRewardedId: reward },
  };
};
