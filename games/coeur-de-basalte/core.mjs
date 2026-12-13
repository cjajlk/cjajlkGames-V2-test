
export const N=5, AXES=['X','Y','Z'];
export const START=Object.freeze([[1,1,1],[1,1,3],[1,3,2],[2,2,2],[3,1,2],[3,3,1],[3,3,3]].map(Object.freeze));
export const eq=(a,b)=>a.every((v,i)=>v===b[i]);
export const labels={X:['Z','Y','X'],Y:['X','Z','Y'],Z:['X','Y','Z']};
export function cell(axis,u,v,depth){
 if(axis==='X')return [N-1-depth,v,u];
 if(axis==='Y')return [u,N-1-depth,v];
 return [u,v,N-1-depth];
}
export const line=(axis,u,v)=>Array.from({length:N},(_,d)=>cell(axis,u,v,d));
export const onLine=(secret,axis,u,v)=>line(axis,u,v).some(p=>eq(p,secret));
export function spectrum(secret,axis,u,v){
 return line(axis,u,v).map(p=>Math.min(4,p.reduce((s,n,i)=>s+Math.abs(n-secret[i]),0)));
}
export const echo=(secret,axis,u,v,depth)=>cell(axis,u,v,depth).every((n,i)=>Math.abs(n-secret[i])<=1);
export const encode=key=>key.map(v=>v+1).join(' · ');
export const valid=(axis,u,v,d=0)=>AXES.includes(axis)&&[u,v,d].every(n=>Number.isInteger(n)&&n>=0&&n<N);
export function createRun(secret){
 if(!START.some(p=>eq(p,secret)))throw Error('Unknown monolith');
 return {secret,candidates:START.map(p=>p.slice()), cores:3, probes:2, entries:[], result:'active'};
}
export function use(run, kind, axis,u,v,depth){
 if(run.result!=='active'||!valid(axis,u,v,depth))return null;
 const similar=e=>e.kind===kind&&e.axis===axis&&e.u===u&&e.v===v&&(kind!=='probe'||e.depth===depth);
 if(kind==='core'&&run.cores>0){
   if(run.entries.some(similar))return {error:'Déjà foré sur cette ligne.'};
   run.cores--;
   if(onLine(run.secret,axis,u,v)){run.result='broken';return {kind,axis,u,v,broken:true};}
   const levels=spectrum(run.secret,axis,u,v);
   run.candidates=run.candidates.filter(p=>spectrum(p,axis,u,v).every((v,i)=>v===levels[i]));
   const entry={kind,axis,u,v,levels};run.entries.push(entry);return entry;
 }
 if(kind==='probe'&&run.probes>0){
   if(run.entries.some(similar))return {error:'Déjà sondé ce volume.'};
   run.probes--;
   const positive=echo(run.secret,axis,u,v,depth);
   run.candidates=run.candidates.filter(p=>echo(p,axis,u,v,depth)===positive);
   const entry={kind,axis,u,v,depth,positive};run.entries.push(entry);return entry;
 }
 if(kind==='extract'){
   const point=cell(axis,u,v,depth);
   if(!run.candidates.some(p=>eq(p,point)))return {error:'Cette cellule est exclue par les relevés. Choisis une autre position.'};
   if(!eq(point,run.secret)){run.result='missed';return {kind,axis,u,v,depth,missed:true};}
   run.result='won';return {kind,axis,u,v,depth,point};
 }
 return {error:'Outil épuisé. Consulte les relevés ou recommence le bloc.'};
}
export function safeSuggestion(candidates,has){
 let best=null,score=0;
 for(const axis of AXES)for(let u=0;u<N;u++)for(let v=0;v<N;v++){
   if(candidates.some(p=>onLine(p,axis,u,v))||has(axis,u,v))continue;
   const histogram=new Map();
   for(const p of candidates){const id=spectrum(p,axis,u,v).join('');histogram.set(id,(histogram.get(id)||0)+1);}
   const info=candidates.length-Math.max(...histogram.values());
   if(info>score){best={axis,u,v};score=info;}
 }
 return best;
}
