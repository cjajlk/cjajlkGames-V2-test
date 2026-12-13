import {atlas,oreMission,leafMission,oreStats,goOre,scanLeaf,chooseLeaf} from './terrain-missions.mjs?v=10';
export const HULL=5, FOOD=4;
const nat=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const cap=(n,max)=>Math.min(nat(n),max);
export function restoreVoyage(v){
 return {ore:nat(v?.ore),food:nat(v?.food),hull:v?.hull===true,pantry:v?.hull===true&&v?.pantry===true,
  left:v?.hull===true&&v?.pantry===true&&v?.left===true,oSerial:cap(v?.oSerial,999999),fSerial:cap(v?.fSerial,999999),
  medals:[...new Set(Array.isArray(v?.medals)?v.medals.filter(n=>Number.isInteger(n)&&n>=0&&n<atlas.length):[])],
  current:restoreFlight(v?.current,v),gold:v?.left===true&&v?.gold===true,bestOre:cap(v?.bestOre,4),bestFood:cap(v?.bestFood,2),sorties:nat(v?.sorties)};
}
export function upgrade(v,type){
 if(type==='hull'&&!v.hull&&v.ore>=HULL){v.ore-=HULL;v.hull=true;return true;}
 if(type==='pantry'&&v.hull&&!v.pantry&&v.food>=FOOD){v.food-=FOOD;v.pantry=true;return true;}
 if(type==='launch'&&v.hull&&v.pantry&&!v.left){v.left=true;return true;}
 if(type==='paint'&&v.left&&v.medals.length>=6){v.gold=!v.gold;return true;}
 return false;
}
export function enter(v,type,n=null){
 if(n!==null){
  const a=atlas[n];if(!v.left||!a||a.type!==type) return null;
  return type==='ore'?oreMission(a.seed,n):leafMission(a.seed,n);
 }
 if(type==='ore'){const i=v.oSerial;v.oSerial=(i+1)%1000000;return oreMission(i);}
 if(type==='leaf'&&v.hull){const i=v.fSerial;v.fSerial=(i+1)%1000000;return leafMission(i);}
 return null;
}
export function returnVoyage(v,m){
 if(!m||m.done)return null;
 let gain=0;
 if(m.type==='ore'){
  if(m.grid[m.path.at(-1)]!=='E')return null;
  gain=oreStats(m).total;if(gain<m.min)return null;
 }else if(m.type==='leaf'){
  if(m.picked.length!==2)return null;
  gain=m.picked.filter(i=>m.specimens[i].ok).length;
 }else return null;
 m.done=true;
 if(m.n===null){
  v.sorties=Math.min(Number.MAX_SAFE_INTEGER,v.sorties+1);
  if(m.type==='ore'){v.bestOre=Math.max(v.bestOre,gain);v.ore=Math.min(Number.MAX_SAFE_INTEGER,v.ore+gain);}
  else {v.bestFood=Math.max(v.bestFood,gain);v.food=Math.min(Number.MAX_SAFE_INTEGER,v.food+gain);}
 }else if((m.type==='ore'||gain===2)&&!v.medals.includes(m.n))v.medals.push(m.n);
 return {gain,medal:m.n!==null&&(m.type==='ore'||gain===2)};
}

export function flightState(m){
 if(!m||m.done)return null;
 return {type:m.type,seed:m.seed,n:m.n,path:m.path?.slice(),scans:m.scanHistory?.slice(),picked:m.picked?.slice()};
}
export function recoverFlight(f){
 if(!f)return null;
 const m=f.type==='ore'?oreMission(f.seed,f.n):leafMission(f.seed,f.n);
 if(m.type==='ore'){for(const i of f.path||[])if(!goOre(m,i))break;}
 else{for(const i of f.scans||[])scanLeaf(m,i);for(const i of f.picked||[])chooseLeaf(m,i);}
 return m;
}
function restoreFlight(f,v){
 if(!f||!['ore','leaf'].includes(f.type)||!Number.isInteger(f.seed)||f.seed<0||f.seed>999999||
    f.type==='leaf'&&v?.hull!==true)return null;
 if(f.n!==null&&(!Number.isInteger(f.n)||v?.left!==true||atlas[f.n]?.type!==f.type||atlas[f.n].seed!==f.seed))return null;
 const safe=(a,n)=>Array.isArray(a)?a.slice(0,n).filter(Number.isInteger):[];
 return {type:f.type,seed:f.seed,n:f.n,path:safe(f.path,14),scans:safe(f.scans,3),picked:safe(f.picked,2)};
}
