const rng=s=>()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296};
export const atlas=[
 {type:'ore',seed:214,name:'La Coulée froide',detail:'3 alliages sans chaleur',heat:0,moves:12,min:3},
 {type:'leaf',seed:32,name:'Clairière à l’aveugle',detail:'2 plants · 2 analyses doubles',scans:2,paired:true},
 {type:'ore',seed:93,name:'Le Crochet d’obsidienne',detail:'3 alliages en 10 pas maximum',heat:2,moves:10,min:3},
 {type:'leaf',seed:519,name:'Deux précieuses',detail:'2 plants dans la brume · 3 analyses',scans:3},
 {type:'ore',seed:61,name:'La Veine d’or',detail:'4 alliages · 1 chaleur maximum',heat:1,moves:13,min:4},
 {type:'leaf',seed:388,name:'Le Verger inversé',detail:'2 plants au profil inversé · 2 analyses doubles',scans:2,paired:true},
 {type:'ore',seed:401,name:'Ultime cisaille',detail:'4 alliages en 11 pas maximum',heat:2,moves:11,min:4},
 {type:'leaf',seed:773,name:'Le Dernier herbier',detail:'2 plants à identifier · 3 analyses',scans:3}
];
const levels=['Brasier des tours','Digue de cendres','Les Forges basses','Le Cratère fendu','Les Dents de verre','Faille de Silex'];
const biomes=['Canopée bleue','Jardins de rosée','Bassin des spores','Lisière argentée','Mares phosphorescentes','Forêt des lanternes'];
const width=7,height=6;
const adj=(a,b)=>Math.abs(a%width-b%width)+Math.abs(Math.floor(a/width)-Math.floor(b/width))===1;
function makeGalleries(seed){
 const rand=rng(seed*713+51);
 return Array.from({length:width*height},(_,i)=>{
  const x=i%width,y=Math.floor(i/width),b=rand();
  if(x===0||x===width-1)return y===1||y===4?(x===0?'S':'E'):'#';
  return b<.18?'#':b<.34?'H':b<.65?'M':'.';
 });
}
export function oreStats(m){
 let heat=0,total=0;
 for(const i of m.path){if(m.grid[i]==='H')heat++;if(m.grid[i]==='M')total++;}
 return {heat,total:Math.min(total,4),steps:Math.max(0,m.path.length-1)};
}
export function goOre(m,i){
 if(!Number.isInteger(i)||i<0||i>=m.grid.length||m.done)return false;
 const k=m.grid[i],last=m.path.at(-1),s=oreStats(m);
 if(!m.path.length){if(k!=='S')return false;}
 else if(m.grid[last]==='E'||!adj(last,i)||m.path.includes(i)||k==='#'||k==='S'||s.steps>=m.moves||
  k==='H'&&s.heat>=m.heat||k==='E'&&s.total<m.min)return false;
 m.path.push(i);return true;
}
export function solveOre(m,need=m.min){
 const {grid,heat,moves}=m, seen=new Uint8Array(grid.length),travel=[];
 function dig(at,room,hot,ore){
  if(grid[at]==='E')return ore>=need?travel.slice():null;
  if(!room)return null;
  for(const delta of [-7,1,7,-1]){
   const j=at+delta,k=grid[j];
   if(!k||k==='#'||k==='S'||seen[j]||!adj(at,j)||k==='H'&&hot>=heat)continue;
   seen[j]=1;travel.push(j);const out=dig(j,room-1,hot+(k==='H'),ore+(k==='M'));if(out)return out;
   travel.pop();seen[j]=0;
  }
  return null;
 }
 for(let i=0;i<grid.length;i++)if(grid[i]==='S'){
  seen[i]=1;travel.push(i);const found=dig(i,moves,0,0);if(found)return found;
  seen[i]=0;travel.pop();
 }
 return null;
}
export function oreMission(seed,n=null){
 const a=n===null?null:atlas[n],hard=!a&&seed>=2;
 const m={type:'ore',n,seed,name:a?.name||levels[seed%levels.length],heat:a?.heat??(hard?1:2),moves:a?.moves??(hard?11:12),min:a?.min??2,path:[],done:false};
 for(let attempt=0;attempt<42;attempt++){
  m.grid=makeGalleries(seed+attempt*7879);
  if(solveOre(m,Math.max(3,m.min)))return m;
 }
 m.grid=['#######','SMM.MM E'.replace(' ',''),'#..H.M#','#M#.M.#','S.H.M.E','#######'].join('').split('');
 return m;
}
const names=['Ailette','Dendrite','Hélice','Fronde','Clochette','Pétale'];
export function leafMission(seed,n=null){
 const a=n===null?null:atlas[n],rand=rng(seed*601+2424),f=seed%2,g=(seed>>1)%2,q=(seed>>2)%2,salt=!!((seed>>3)%2);
 const species=['frondes striées','frondes lisses'],tone=['bleu','ambre'],list=[];
 for(let i=0;i<6;i++)list.push({type:i<4?f:1-f,glow:i===2?1-g:g,salt:i===3?!salt:salt,ok:i<2});
 for(let j=list.length-1;j>0;j--){const i=Math.floor(rand()*(j+1));[list[i],list[j]]=[list[j],list[i]];}
 return {type:'leaf',seed,n,paired:!!a?.paired,scans:a?.scans??3,name:a?.name||biomes[seed%biomes.length],species:species[f],tone:tone[g],salt,
  specimens:list.map((p,i)=>({...p,name:names[(i+q)%6]+' '+(i+1),shape:species[p.type],color:tone[p.glow]})),seen:[],scanHistory:[],picked:[],used:0,done:false};
}
export function scanLeaf(m,i){
 if(m.done||!Number.isInteger(i)||!m.specimens[i]||m.seen.includes(i)||m.used>=m.scans)return false;
 m.seen.push(i);m.scanHistory.push(i);m.used++;
 if(m.paired){const j=m.specimens.findIndex((p,j)=>p.shape===m.specimens[i].shape&&!m.seen.includes(j));if(j>=0)m.seen.push(j);}
 return true;
}
export function chooseLeaf(m,i){
 if(m.done||!Number.isInteger(i)||!m.specimens[i])return false;
 if(m.picked.includes(i))m.picked=m.picked.filter(x=>x!==i);
 else if(m.picked.length<2)m.picked.push(i);else return false;
 return true;
}