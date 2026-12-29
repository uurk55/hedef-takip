export const sections = ['home', 'calendar', 'reports', 'settings'] as const;
type Section = typeof sections[number];
const actionNames = ['goal_saved','step_completed','goal_completed'] as const;
type Event = {name:typeof actionNames[number];params:Record<string,never>} | {name:'section_view';params:{section:Section}};
export function validateEvent(name:unknown, params:unknown={}):Event|undefined {
  if(typeof name!=='string'||typeof params!=='object'||params===null||Object.getPrototypeOf(params)!==Object.prototype)return;
  const desc=Object.getOwnPropertyDescriptors(params);
  if(Reflect.ownKeys(desc).length!==Object.getOwnPropertyNames(desc).length)return;
  const keys=Object.keys(desc); if(keys.some(k=>!('value' in desc[k])))return;
  if(name==='section_view'&&keys.length===1&&keys[0]==='section'&&sections.includes(desc.section.value))return {name,params:{section:desc.section.value}};
  if(actionNames.includes(name as typeof actionNames[number])&&keys.length===0)return {name:name as typeof actionNames[number],params:{}};
}
export type GoalSignal={id:string;status:string;steps:{id:string;done:boolean}[]};
export function compareCommittedGoals(previous:GoalSignal[],next:GoalSignal[]){
  const old=new Map(previous.map(g=>[g.id,g]));
  let added=0,steps=0,completed=0;
  for(const g of next){
    const prev=old.get(g.id);
    if(!prev){added++;continue;}
    const prevSteps=new Map(prev.steps.map(s=>[s.id,s.done]));
    steps+=new Set(g.steps.filter(s=>s.done&&prevSteps.get(s.id)===false).map(s=>s.id)).size;
    if(g.status==='done'&&prev.status!=='done')completed++;
  }
  return {added,steps,completed};
}
export type Preferences={analytics:boolean;diagnostics:boolean};
export function parsePreferences(raw:string|null):Preferences{
  try {const v=JSON.parse(raw||'{}');return {analytics:v?.analytics===true,diagnostics:v?.diagnostics===true};}
  catch{return {analytics:false,diagnostics:false};}
}
