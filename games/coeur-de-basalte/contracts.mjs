import {restoreVoyage} from './voyage.mjs?v=10';
import {START,eq,cell} from './core.mjs';
import {routes,possible,useSector} from './expedition.mjs';

export const LIMIT=4, CALIBRATION=6, REACTOR=8, BATTERY=3, BIT_CRYSTAL=4, BIT_ICE=1;
export const contracts={
 ice:{name:"Nivéa · Glaces conductrices",explain:"Trois gisements gelés. Isole la signature avant d’extraire : une erreur peut fracturer le conducteur."},
 clear:{name:'Récolte sûre',explain:'Quatre petits gisements. Chaque cristal remplit une place et ajoute une unité à la réserve.'},
 vein:{name:'Filon fragile',explain:'Deux filons à gros rendement et un petit gisement. Un gros cristal prend deux places et rapporte trois unités ; choisis ce que tu ramènes.'},
 map:{name:'Relevé de terrain',explain:'Cinq signatures possibles, quatre scans. Localise un gisement riche sans forer ; il bonifiera ta prochaine récolte.'}
};
const natural=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function cleanOps(o){
 return {stock:natural(o?.stock), serial:natural(o?.serial)%1000000, marker:o?.marker===true, calibrated:o?.calibrated===true,
   powered:o?.powered===true,battery:o?.powered===true&&o?.battery===true,ice:natural(o?.ice),bit:o?.powered===true&&o?.battery===true&&o?.bit===true,trips:natural(o?.trips),signalColor:o?.signalColor===true,voyage:restoreVoyage(o?.voyage)};
}
export function calibrate(o){
 if(o.calibrated||o.stock<CALIBRATION)return false;
 o.stock-=CALIBRATION;o.calibrated=true;return true;
}
export function powerReactor(o){
 if(o.powered||o.stock<REACTOR)return false;
 o.stock-=REACTOR;o.powered=true;return true;
}
export function installBattery(o){
 if(!o.powered||o.battery||o.ice<BATTERY)return false;
 o.ice-=BATTERY;o.battery=true;return true;
}
export function installBit(o){
 if(!o.battery||o.bit||o.stock<BIT_CRYSTAL||o.ice<BIT_ICE)return false;
 o.stock-=BIT_CRYSTAL;o.ice-=BIT_ICE;o.bit=true;return true;
}
export function depart(o,type){
 if(!Object.hasOwn(contracts,type)||(type==="ice"&&!o.powered))return null;
 const serial=o.serial;o.serial=(serial+1)%1000000;
 const manifest=type==='clear'?['small','small','small','small']:type==='vein'?['large','small','large']:type==='ice'?(o.bit?['ice','ice','ice','deep']:['ice','ice','ice']):['map'];
 if(type==='vein'&&serial%2)manifest.push(manifest.shift());
 return {type,serial,manifest,seen:manifest.map(()=>false),current:-1,cargo:[],mapOK:false,returned:false};
}
export function measurements(s){
 return {slots:s.cargo.reduce((a,x)=>a+x.size,0),units:s.cargo.reduce((a,x)=>a+x.units,0)};
}
const smallBase=START;
const largeBase=routes[1].sectors[1].sets.map(s=>s[0]);
const mapBase=[[1,1,1],[1,1,3],[1,3,1],[3,1,3],[3,3,3]];
const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
export function selectProspect(s,id,calibrated){
 if(s.returned||!Number.isInteger(id)||id<0||id>=s.manifest.length||s.seen[id])return null;
 const kind=s.manifest[id],size=kind==='large'||kind==='deep'?2:kind==='map'?0:1;
 if(measurements(s).slots+size>LIMIT)return null;
 s.current=id;s.seen[id]=true;
 const nonce=s.serial*7+id*13,base=kind==='small'?smallBase:kind==='large'||kind==='deep'?largeBase:mapBase;
 const perm=perms[nonce%perms.length],flip=Math.floor(nonce/5)%8;
 const map=p=>perm.map((i,j)=>flip&(1<<j)?4-p[i]:p[i]);
 const candidates=base.map(map), pick=nonce%base.length;
 const r={sector:kind==='large'||kind==='deep'?1:0,route:2,hypotheses:candidates.map(p=>[p]),candidates,secret:[candidates[pick]],cores:kind==='map'?0:kind==='large'?4:kind==='deep'?5:3,probes:kind==='deep'?5:kind==='map'||kind==='ice'?4:2+(calibrated?1:0),entries:[],captured:[],result:'active',prospect:kind};
 return r;
}
export function actOnProspect(r,kind,a,u,v,depth){
 if((r.prospect==='ice'||r.prospect==='deep')&&kind==='extract'&&possible(r)!==1)return {error:'Isole la signature avant d’extraire le conducteur.'};
 if(r.prospect!=='map')return useSector(r,kind,a,u,v,depth);
 if(kind==='core')return {error:'Le relevé se fait sans forage.'};
 if(kind==='extract'&&(possible(r)!==1||!eq(cell(a,u,v,depth),r.candidates[0])))return {error:'Écarte d’abord les autres signatures.'};
 return useSector(r,kind,a,u,v,depth);
}
export function loadCargo(s,r){
 if(!r||r.result!=='won'||r.loaded||s.returned)return false;
 r.loaded=true;
 if(r.prospect==='map'){s.mapOK=true;return true;}
 const large=r.prospect==='large',deep=r.prospect==='deep',payload={size:large||deep?2:1,units:large?3:deep?2:1};
 if(measurements(s).slots+payload.size>LIMIT)return false;
 s.cargo.push(payload);return true;
}
export function deposit(o,s){
 if(s.returned)return null;
 s.returned=true;const m=measurements(s);let bonus=0;
 if(s.type==='ice'){o.ice=Math.min(Number.MAX_SAFE_INTEGER,o.ice+m.units);o.trips=Math.min(Number.MAX_SAFE_INTEGER,o.trips+1);return {...m,bonus,mapped:false,ice:true};}
 if(s.mapOK)o.marker=true;
 else if(m.units>0&&o.marker){bonus=2;o.marker=false;}
 o.stock=Math.min(Number.MAX_SAFE_INTEGER,o.stock+m.units+bonus);
 o.trips=Math.min(Number.MAX_SAFE_INTEGER,o.trips+1);
 return {...m,bonus,mapped:s.mapOK};
}
