const assert = require('node:assert/strict');
const base = require('../app.json').expo;
const resolveConfig = require('../app.config.js');
const eas = require('../eas.json');
const envKeys = ['EAS_BUILD_PLATFORM', 'EAS_BUILD_PROFILE', 'HEDEF_IOS_PRODUCTION',
  'HEDEF_IOS_ADMOB_APP_ID', 'HEDEF_IOS_ADMOB_BANNER_ID', 'HEDEF_IOS_ADMOB_REWARDED_ID'];
const originalEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
try {
  envKeys.forEach(key => delete process.env[key]);
  const test = resolveConfig({config:base});
  assert.deepEqual(test.android, base.android);
  assert.equal(test.android.package, 'com.hedeftakip.app');
  assert.equal(test.android.versionCode, 2);
  const adPlugin = config => config.plugins.find(x => Array.isArray(x) && x[0] === 'react-native-google-mobile-ads')[1];
  assert.equal(adPlugin(test).androidAppId, adPlugin(base).androidAppId);
  assert.equal(adPlugin(test).iosAppId, 'ca-app-pub-3940256099942544~1458002511');
  assert.equal(test.extra.iosTestAds,true);
  assert.equal(test.ios.bundleIdentifier,'com.hedeftakip.app');
  assert.equal(test.ios.icon,'./assets/icon-ios.png');
  assert.equal(test.ios.infoPlist.CFBundleDisplayName,'Hedef Takip');
  assert.equal(eas.build['ios-simulator'].ios.simulator,true);
  assert.equal(eas.build['ios-testflight'].distribution,'store');
  assert.equal(eas.build['ios-production'].env.HEDEF_IOS_PRODUCTION,'1');
  process.env.HEDEF_IOS_PRODUCTION='1';
  assert.throws(() => resolveConfig({config:base}), /iOS production/);
  Object.assign(process.env, {
    HEDEF_IOS_ADMOB_APP_ID:'ca-app-pub-3940256099942544~1458002511',
    HEDEF_IOS_ADMOB_BANNER_ID:'ca-app-pub-3940256099942544/1',
    HEDEF_IOS_ADMOB_REWARDED_ID:'ca-app-pub-3940256099942544/2',
  });
  assert.throws(() => resolveConfig({config:base}), /iOS production/);
  Object.assign(process.env, {
    HEDEF_IOS_ADMOB_APP_ID:'ca-app-pub-4029517329896897~8372176896',
    HEDEF_IOS_ADMOB_BANNER_ID:'ca-app-pub-4029517329896897/3079310008',
    HEDEF_IOS_ADMOB_REWARDED_ID:'ca-app-pub-4029517329896897/8642611961',
  });
  assert.throws(() => resolveConfig({config:base}), /iOS production/);
  process.env.EAS_BUILD_PLATFORM='android';
  assert.deepEqual(resolveConfig({config:base}).android,base.android);
  delete process.env.HEDEF_IOS_PRODUCTION;
  process.env.EAS_BUILD_PLATFORM='ios';
  process.env.EAS_BUILD_PROFILE='production';
  assert.throws(() => resolveConfig({config:base}), /iOS production/);
  console.log('PASS: iOS profiles, demo ID, production guard, Android config unchanged');
} finally {
  for (const [key,value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key]; else process.env[key]=value;
  }
}
