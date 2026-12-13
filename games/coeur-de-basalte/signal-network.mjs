export const WIDTH=7, HEIGHT=7;
export const xy=i=>[i%WIDTH,Math.floor(i/WIDTH)];
const graphCache=new WeakMap();
function blocks(a,b,cells){
 const [x,y]=xy(a),[u,v]=xy(b);
 if(!cells.length)return false;
 return cells.some(i=>{
  const [col,row]=xy(i);let lo=0,hi=1;
  for(const [from,delta,mid] of [[x,u-x,col],[y,v-y,row]]){
   if(Math.abs(delta)<.00001){if(Math.abs(from-mid)>.45)return false;continue;}
   const l=(mid-.45-from)/delta,h=(mid+.45-from)/delta;
   lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));
   if(lo>hi)return false;
  }
  return hi>.00001&&lo<.99999;
 });
}
function prepare(map){
 if(graphCache.has(map))return graphCache.get(map);
 const points=[map.base,...map.targets,...(map.echo==null?[]:[map.echo]),...map.sites],off=points.length-map.sites.length;
 const edges=phase=>points.map((a,i)=>points.reduce((mask,b,j)=>{
  if(i===j||(i>0&&i<off&&j>0&&j<off))return mask;
  const [x,y]=xy(a),[u,v]=xy(b),range=map.high.includes(a)||map.high.includes(b)?4.2:3.15;
  return Math.hypot(u-x,v-y)<=range&&!blocks(a,b,map.wall)&&(!phase||!blocks(a,b,map.storm))?mask|(1<<j):mask;
 },0));
 const out={points,off,low:edges(0),surge:edges(1),terminalMask:(1<<off)-1,goalMask:(1<<(map.targets.length+1))-1,highMask:map.high.reduce((x,p)=>x|(1<<map.sites.indexOf(p)),0)};
 graphCache.set(map,out);return out;
}
const count=n=>{let i=0;while(n){n&=n-1;i++;}return i;};
function coverage(g,chosen,phase,broken=0){
 const graph=phase?g.surge:g.low, enabled=g.terminalMask|((chosen&~broken)<<g.off);
 let todo=1,seen=1;
 while(todo){
  const first=todo&-todo,i=31-Math.clz32(first);todo^=first;
  const found=(i>0&&i<g.off?0:graph[i])&enabled&~seen;todo|=found;seen|=found;
 }
 return seen;
}
function eligible(map,g,mask,phase){
 if((coverage(g,mask,phase)&g.goalMask)!==g.goalMask)return false;
 if(map.mode!=='spare')return true;
 for(let alive=mask;alive;alive&=alive-1){
  if((coverage(g,mask,phase,alive&-alive)&g.goalMask)!==g.goalMask)return false;
 }
 return true;
}
export function solution(map,{minimum=0,goalEcho=false}={}){
 const g=prepare(map);let best=Infinity,mask=0,n=0;
 for(let m=0;m<1<<map.sites.length;m++){
  const cost=count(m)+count(m&g.highMask);
  if(cost>best||cost<minimum)continue;
  if(!eligible(map,g,m,0)||(map.mode!=='day'&&!eligible(map,g,m,1)))continue;
  if(goalEcho&&(map.echo==null||!(coverage(g,m,0)&(1<<(g.off-1)))))continue;
  if(cost<best){best=cost;mask=m;n=0;}n++;
 }
 return Number.isFinite(best)?{cost:best,count:n,sites:map.sites.filter((_,i)=>mask&(1<<i))}:null;
}
export function assess(map,chosen,phase=0){
 const g=prepare(map);let mask=0;
 for(const i of chosen){const j=map.sites.indexOf(i);if(j>=0)mask|=1<<j;}
 const cost=count(mask)+map.high.filter(c=>chosen.includes(c)).length;
 const normalLow=coverage(g,mask,0),normalHigh=coverage(g,mask,1),seen=phase?normalHigh:normalLow,active=map.targets.map((_,i)=>!!(seen&(1<<(i+1))));
 const low=(normalLow&g.goalMask)===g.goalMask,high=(normalHigh&g.goalMask)===g.goalMask,needHigh=map.mode!=='day';
 const robust=map.mode!=='spare'||(eligible(map,g,mask,0)&&eligible(map,g,mask,1));
 const all=low&&(!needHigh||high)&&robust,echo=map.echo!=null&&!!(normalLow&(1<<(g.off-1)));
 const pairs=[],edges=phase?g.surge:g.low,enabled=g.terminalMask|(mask<<g.off);
 for(let i=0;i<g.points.length;i++)for(let j=i+1;j<g.points.length;j++){
  if((enabled&(1<<i))&&(enabled&(1<<j))&&(edges[i]&(1<<j)))pairs.push([g.points[i],g.points[j],!!(seen&(1<<i))&&!!(seen&(1<<j))]);
 }
 const weak=map.mode==='spare'&&low&&high?map.sites.filter((_,i)=>(mask&(1<<i))&&((coverage(g,mask,0,1<<i)&g.goalMask)!==g.goalMask||(coverage(g,mask,1,1<<i)&g.goalMask)!==g.goalMask)):[];
 return {cost,active,low,high,robust,all,echo,pairs,weak};
}
