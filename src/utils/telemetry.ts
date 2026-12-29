import AsyncStorage from '@react-native-async-storage/async-storage';
import {isAndroidAnalyticsPilot} from './buildVariant';
import {useSyncExternalStore} from 'react';
import {validateEvent,parsePreferences, type Preferences} from './telemetryCore';

const KEY='@hedef_telemetry_permissions_v1';
export const telemetryAvailable = isAndroidAnalyticsPilot;
type State=Preferences & {ready:boolean;busy:boolean;error:boolean};
let state:State={analytics:false,diagnostics:false,ready:false,busy:false,error:false};
let allowed=false;
let consentEpoch=0;
let pending:Promise<void> = Promise.resolve();
let started:Promise<void>|undefined;
const listeners=new Set<()=>void>();
function publish(next:Partial<State>){state={...state,...next};listeners.forEach(fn=>fn());}
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn);};}
export function useTelemetryPreferences(){return useSyncExternalStore(subscribe,()=>state);}

async function natives() {
  const [a,c]=await Promise.all([import('@react-native-firebase/analytics'),import('@react-native-firebase/crashlytics')]);
  return {a,c,analytics:a.getAnalytics(),crash:c.getCrashlytics()};
}
async function apply(value:Preferences, clearAnalytics:boolean, clearCrashes=clearAnalytics) {
  const {a,c,analytics,crash}=await natives();
  // Disable first; no consent model related to ads is ever granted here.
  if (!value.analytics) await a.setAnalyticsCollectionEnabled(analytics,false);
  if (!value.diagnostics || clearCrashes) await c.setCrashlyticsCollectionEnabled(crash,false);
  await a.setConsent(analytics,{analytics_storage:value.analytics,ad_storage:false,ad_user_data:false,ad_personalization:false});
  if (value.analytics) await a.setAnalyticsCollectionEnabled(analytics,true);
  else if (clearAnalytics) await a.resetAnalyticsData(analytics);
  // Clear pre-consent crash reports before enabling to avoid retrospective disclosure.
  if (clearCrashes) await c.deleteUnsentReports(crash);
  if (value.diagnostics) await c.setCrashlyticsCollectionEnabled(crash,true);
  allowed=value.analytics;
}
function failClosed(){consentEpoch++;allowed=false;publish({analytics:false,diagnostics:false,ready:true,busy:false,error:true});}
export function initializeTelemetry():Promise<void> {
  if (!telemetryAvailable) return Promise.resolve();
  if (!started) started=(async()=>{
    try {
      const prefs=parsePreferences(await AsyncStorage.getItem(KEY));
      await apply(prefs,false);
      publish({...prefs,ready:true,busy:false,error:false});
    } catch {await apply({analytics:false,diagnostics:false},true).catch(()=>{});failClosed();}
  })();
  return started;
}
export async function changeTelemetryPreference(key:keyof Preferences,value:boolean):Promise<boolean>{
  if (!telemetryAvailable) return false;
  await initializeTelemetry();
  if (state.busy) return false;
  consentEpoch++;allowed=false;
  publish({busy:true,error:false});
  const next={analytics:state.analytics,diagnostics:state.diagnostics,[key]:value};
  let ok=false;
  const task=async()=>{
    try {
      // Opt-in is persisted before enabling native collection. Native opt-out occurs first.
      if (value) await AsyncStorage.setItem(KEY,JSON.stringify(next));
      await apply(next,key==='analytics',key==='diagnostics');
      if (!value) await AsyncStorage.setItem(KEY,JSON.stringify(next));
      publish({...next,busy:false,error:false});ok=true;
    } catch {
      await apply({analytics:false,diagnostics:false},true).catch(()=>{});
      await AsyncStorage.removeItem(KEY).catch(()=>{});
      failClosed();
    }
  };
  pending=pending.then(task,task);await pending;return ok;
}
export async function forgetTelemetryPreferences() {
  if (!telemetryAvailable) return;
  await initializeTelemetry();
  consentEpoch++;allowed=false;publish({busy:true});
  const task=async()=>{
    try {await apply({analytics:false,diagnostics:false},true);await AsyncStorage.removeItem(KEY);publish({analytics:false,diagnostics:false,busy:false,error:false});}
    catch {failClosed();throw new Error('Telemetry permission reset failed');}
  };
  pending=pending.then(task,task);await pending;
}
export function mayTrackTelemetry(){return telemetryAvailable && allowed && !state.busy;}
export function telemetryConsentEpoch(){return mayTrackTelemetry()?consentEpoch:null;}
export async function trackTelemetry(name:unknown,params:unknown={}) {
  if (!telemetryAvailable || !allowed || state.busy) return;
  const epoch=consentEpoch;
  try{
    const event=validateEvent(name,params);if(!event)return;
    const {a,analytics}=await natives();
    if (!allowed || state.busy || epoch!==consentEpoch) return;
    await a.logEvent(analytics,event.name,event.params);
  }catch{/* Telemetry must never interrupt app usage. */}
}

