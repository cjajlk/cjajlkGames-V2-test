import {maps} from './signal-maps.mjs?v=11';
import {assess} from './signal-network.mjs?v=11';
export const KEY='coeur-de-basalte.les-brumes.v1';
export function unlocked(state){return Math.min(maps.length-1,state.records.findIndex(x=>x===null)<0?maps.length-1:state.records.findIndex(x=>x===null));}
export function clearCount(s){return s.records.filter(x=>x!==null).length;}
export function restore(p){
 const records=maps.map((m,i)=>{
  const raw=p?.records?.[i];
  return raw&&Number.isInteger(raw.cost)&&raw.cost>=m.best&&raw.cost<=m.budget?{cost:raw.cost,echo:m.echo!==null&&raw.echo===true}:null;
 });
 for(let i=1;i<records.length;i++)if(records[i-1]===null)records[i]=null;
 const s={records,plans:[],index:0,amber:p?.amber===true};
 const max=unlocked(s);
 s.index=Number.isInteger(p?.index)&&p.index>=0&&p.index<=max?p.index:max;
 s.plans=maps.map((m,i)=>{
  if(i>max||!Array.isArray(p?.plans?.[i]))return [];
  const a=[...new Set(p.plans[i].slice(0,20).filter(x=>m.sites.includes(x)))];
  return assess(m,a).cost<=m.budget?a:[];
 });
 return s;
}
export function select(s,i){
 if(!Number.isInteger(i)||i<0||i>unlocked(s))return false;
 s.index=i;return true;
}
export function toggle(s,i){
 const m=maps[s.index],a=s.plans[s.index];
 if(!m.sites.includes(i))return false;
 const next=a.includes(i)?a.filter(x=>x!==i):[...a,i];
 if(assess(m,next).cost>m.budget)return false;
 s.plans[s.index]=next;return true;
}
export function confirmSignal(s){
 const m=maps[s.index],now=assess(m,s.plans[s.index]);
 if(!now.all||now.cost>m.budget)return null;
 const prev=s.records[s.index];
 s.records[s.index]={cost:Math.min(prev?.cost??Infinity,now.cost),echo:now.echo||prev?.echo===true};
 return {cost:now.cost,echo:now.echo,finished:clearCount(s)===maps.length,first:!prev,medal:s.records[s.index].cost===m.best};
}
