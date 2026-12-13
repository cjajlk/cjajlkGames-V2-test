import {START,AXES,N,eq,valid,cell,line,echo,createRun,use,safeSuggestion,onLine} from './core.mjs';
const singles=pts=>pts.map(p=>[p]);
const ring=[[1,1,1],[1,1,3],[1,2,2],[1,3,1],[1,3,3],[2,1,2],[2,2,1],[2,2,3],[2,3,2],[3,1,1],[3,1,3],[3,2,2],[3,3,1],[3,3,3]];
const veins=[];
for(const a of [1,2,3])for(const b of [1,2,3]){
 veins.push([[a,b,1],[a,b,2],[a===3?a-1:a+1,b,2]]);
 veins.push([[a,b,3],[a,b,2],[a,b===3?b-1:b+1,2]]);
}
export const sectors=[
 {name:'Basalte fissuré',core:'Cœur d’ambre',tone:'ambre',intro:'Récupère un premier cœur intact. La chaleur des morceaux te dit à quelle distance il se trouve.',cores:3,probes:2,sets:singles(START),secret:[START[3]],gold:2},
 {name:'Schiste sous pression',core:'Cœur de givre',tone:'givre',intro:'Le gaz brouille certains morceaux, marqués « Brouillé ». Ils ne donnent aucun indice. Croise les mesures sur plusieurs faces ou utilise la sonde, que le gaz ne gêne pas.',cores:4,probes:2,sets:singles(ring),secret:[ring[7]],gold:2},
 {name:'Faille violette',core:'Cœur prismatique',tone:'violet',intro:'Le cœur forme un filon de trois cases reliées. Le forage indique la distance à la partie la plus proche. Identifie un seul tracé possible, puis extrais ses trois morceaux.',cores:5,probes:2,sets:veins,secret:veins[14],gold:3},
];
const tVeins=[];
for(const [a,b,c] of [[1,2,2],[2,1,2],[2,2,1],[2,2,2],[2,2,3],[2,3,2],[3,2,2]]){
 tVeins.push([[a-1,b,c],[a,b,c],[a+1,b,c],[a,b<3?b+1:b-1,c]]);
 tVeins.push([[a,b,c-1],[a,b,c],[a,b,c+1],[a<3?a+1:a-1,b,c]]);
}
const extra=[...ring,[1,2,1],[1,2,3],[2,1,1],[2,3,3],[3,2,1],[3,2,3]];
const fissures=ring.filter((_,i)=>![2,6,9,13].includes(i));
export const routes=[
 {name:'Signal de retour',labels:['Ambre','Givre','Prismatique'],sectors},
 {name:'Les Roches de l’ombre',labels:['Cuivre','Opale','Astre'],sectors:[
  {name:'Brèche cuivrée',core:'Cœur de cuivre',tone:'ambre',intro:'Les pistes ne sont pas aux mêmes endroits. Observe la chaleur puis croise les relevés ; cette expédition ne choisit pas les lignes à ta place.',cores:3,probes:2,sets:singles(fissures),secret:[fissures[6]],gold:2},
  {name:'Schiste opalin',core:'Cœur d’opale',tone:'givre',intro:'Le gaz brouille davantage de segments. La sonde voit à travers : vérifie un volume avant de viser une autre face.',cores:4,probes:2,sets:singles(extra),secret:[extra[17]],gold:2},
  {name:'Veine stellaire',core:'Cœur d’astre',tone:'violet',intro:'Le cœur forme un T de quatre cases. Identifie son tracé entier, puis récupère les quatre morceaux pour alimenter la balise.',cores:5,probes:2,sets:tVeins,secret:tVeins[11],gold:3},
 ]},
];
export function newSector(i,route=0){
 const s=routes[route]?.sectors[i];
 if(!s)throw RangeError('Secteur inconnu');
 if(i===0&&route===0){const r=createRun(s.secret[0]);return Object.assign(r,{sector:i,route,captured:[]});}
 return {sector:i,route,hypotheses:s.sets.slice(),candidates:points(s.sets),secret:s.secret,cores:s.cores,probes:s.probes,entries:[],captured:[],result:'active'};
}
const d=(a,b)=>a.reduce((sum,n,i)=>sum+Math.abs(n-b[i]),0);
const masked=(axis,u,v,depth)=>depth===(u+2*v+AXES.indexOf(axis))%N||depth===(u+v+2+AXES.indexOf(axis))%N;
export function reading(h,i,a,u,v,route=0){
 return line(a,u,v).map((p,t)=>i===1&&(masked(a,u,v,t)||(route===1&&t===(2*u+v+3)%N))?0:Math.min(4,...h.map(q=>d(q,p))));
}
const points=(sets,captured=[])=>{
 const all=new Map();for(const pack of sets)for(const p of pack)if(!captured.some(q=>eq(q,p)))all.set(p.join(''),p);return [...all.values()];
};
export const possible=r=>r.hypotheses?.length??r.candidates.length;
export const touches=(r,a,u,v)=>r.candidates.some(p=>onLine(p,a,u,v));
export const extractionAllowed=(r,p)=>r.candidates.some(q=>eq(q,p))&&(r.sector!==2||possible(r)===1);
const sameReading=(a,b)=>a.every((x,j)=>x===b[j]);
const measured=(r,a,u,v)=>r.entries.some(e=>e.kind==='core'&&e.axis===a&&e.u===u&&e.v===v);
export function useSector(r,kind,a,u,v,depth){
 if(r.sector===0&&r.route===0)return use(r,kind,a,u,v,depth);
 if(r.result!=='active'||!valid(a,u,v,depth))return null;
 const e={kind,axis:a,u,v,depth};
 if(kind==='extract'){
  const p=cell(a,u,v,depth);
  if(!extractionAllowed(r,p))return {error:'Carte encore incertaine ou case déjà extraite.'};
  if(!r.secret.some(q=>eq(q,p))){r.result='missed';return {...e,missed:true};}
  r.captured.push(p);
  r.candidates=points(r.hypotheses,r.captured);
  if(r.captured.length===r.secret.length)r.result='won';
  return {...e,point:p,remaining:r.secret.length-r.captured.length};
 }
 if(kind!=='core'&&kind!=='probe')return null;
 if(r.entries.some(x=>x.kind===kind&&x.axis===a&&x.u===u&&x.v===v&&(kind==='core'||x.depth===depth)))return {error:'Ce relevé est déjà dans le carnet.'};
 if(kind==='core'){
  if(r.cores<1)return {error:'Plus de forages disponibles.'};
  r.cores--;
  if(r.secret.some(p=>onLine(p,a,u,v))){r.result='broken';return {...e,broken:true};}
  e.levels=reading(r.secret,r.sector,a,u,v,r.route);
  r.hypotheses=r.hypotheses.filter(h=>!h.some(p=>onLine(p,a,u,v))&&sameReading(e.levels,reading(h,r.sector,a,u,v,r.route)));
 }else{
  if(r.probes<1)return {error:'Plus de sondes disponibles.'};
  r.probes--;
  const hit=h=>h.some(p=>echo(p,a,u,v,depth));
  e.positive=hit(r.secret);r.hypotheses=r.hypotheses.filter(h=>hit(h)===e.positive);
 }
 r.candidates=points(r.hypotheses,r.captured);r.entries.push(e);return e;
}
// Safe line recommendation is only a practice aid; the later sectors do not expose it.
export function suggested(r){
 if(r.sector===0&&r.route===0)return safeSuggestion(r.candidates,(a,u,v)=>measured(r,a,u,v));
 let best=null,score=0;
 for(const a of AXES)for(let u=0;u<N;u++)for(let v=0;v<N;v++){
  if(measured(r,a,u,v)||touches(r,a,u,v))continue;
  const counts=new Map();
  for(const h of r.hypotheses){const k=reading(h,r.sector,a,u,v,r.route).join('');counts.set(k,(counts.get(k)||0)+1);}
  const info=r.hypotheses.length-Math.max(...counts.values());
  if(info>score){best={axis:a,u,v};score=info;}
 }
 return best;
}
