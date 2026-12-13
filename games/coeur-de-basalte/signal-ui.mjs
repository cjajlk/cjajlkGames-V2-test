import {maps} from './signal-maps.mjs?v=11';
import {assess,xy} from './signal-network.mjs?v=11';
import {KEY,restore,select,unlocked,toggle,confirmSignal,clearCount} from './signal-progress.mjs?v=11';
const $=id=>document.getElementById(id);
const sv=(tag,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
const kind={base:'Navette',target:'Station',echo:'Écho animal',relay:'Site de balise',high:'Pylône renforcé',wall:'Crête opaque',storm:'Brume de marée haute',empty:'Sol'};
const glyph={base:'⬟',target:'⚑',echo:'◉',relay:'+',high:'++',wall:'',storm:'≈',empty:''};
const letters=['A','B','C','D','E','F','G'];
export function bindSignals({read,canEdit,saveOps}){
 const dialog=$('signals-dialog'),board=$('signal-board'),links=$('signal-links'),archive=$('signal-sectors'),end=$('refuge-dialog');
 let st,phase=0,opened=false;
 try{st=restore(JSON.parse(localStorage.getItem(KEY)));}catch{st=restore();}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch{}}
 function refresh(visible){
  const show=visible&&read().voyage.left;
  $('signal-card').hidden=!show;
  if(!show)return;
  $('signal-summary').textContent=clearCount(st)===maps.length?'Le Havre est ouvert. Améliore tes records ou relève les échos restants.':'Dix secteurs à relier avant de faire entrer le Veilleur à l’abri de la brume.';
  $('signal-count').textContent=clearCount(st)+' / '+maps.length+' secteurs reliés';
  $('signal-open').textContent=clearCount(st)===0?'Ouvrir le chapitre 2':'Reprendre le chapitre 2';
  $('signal-open').disabled=!canEdit();
  $('signal-finish-replay').hidden=clearCount(st)!==maps.length;
 }
 function stateFocus(i){if(i!=null)board.querySelector('[data-pad="'+i+'"]')?.focus({preventScroll:true});}
 function say(s){$('signal-announcement').textContent=s;}
 function draw(focus){
  const m=maps[st.index],chosen=st.plans[st.index],a=assess(m,chosen,phase);
  dialog.dataset.amber=String(read().signalColor&&st.amber);dialog.dataset.phase=String(phase);
  $('signal-title').textContent=String(st.index+1).padStart(2,'0')+' · '+m.name;
  $('signal-intro').textContent=st.index===0?'Pose une balise sur un emplacement + pour relier la navette ⬟ à la station ⚑. Les liens apparaissent s’ils sont à portée et sans crête sur leur trajet. Touche à nouveau pour retirer la balise.':m.intro;
  $('signal-budget').textContent='Balises · '+a.cost+' / '+m.budget+' unités';
  $('signal-targets').textContent='Stations · '+a.active.filter(Boolean).length+' / '+m.targets.length+' à '+(phase?'marée haute':'l’état clair');
  $('signal-phase').hidden=m.mode==='day';
  $('signal-phase-clear').setAttribute('aria-pressed',String(!phase));$('signal-phase-surge').setAttribute('aria-pressed',String(!!phase));
  $('signal-clear-status').textContent=a.low?'Clair : réseau complet':'Clair : réseau incomplet';
  $('signal-surge-status').textContent=a.high?'Marée haute : réseau complet':'Marée haute : réseau incomplet';
  $('signal-surge-status').hidden=m.mode==='day';
  $('signal-spare-status').hidden=m.mode!=='spare';
  $('signal-spare-status').textContent=a.robust?'Panne : réseau stable':a.weak.length?'Panne : la balise '+letters[xy(a.weak[0])[0]]+(xy(a.weak[0])[1]+1)+' a besoin d’un itinéraire de secours':'Panne : relie d’abord les stations aux deux marées';
  $('signal-echo-status').hidden=m.echo===null;
  $('signal-echo-status').textContent=a.echo?'Écho animal relevé · objectif bonus':'Écho animal facultatif · connecte-le à l’état clair';
  $('signal-install').disabled=!a.all;$('signal-reset').disabled=chosen.length===0;
  $('signal-next').hidden=!st.records[st.index]||st.index===maps.length-1;
  $('signal-victory').hidden=clearCount(st)<maps.length;
  $('signal-purchase').hidden=read().signalColor;
  $('signal-purchase').disabled=read().stock<4||!canEdit();
  $('signal-tint').hidden=!read().signalColor;
  $('signal-tint').textContent=st.amber?'Reprendre les balises cyan':'Équiper les balises ambrées';
  $('signal-collection').textContent=st.records.filter((x,i)=>x?.cost===maps[i].best).length+'/'+maps.length+' plans optimaux · '+st.records.filter(x=>x?.echo).length+'/'+maps.filter(x=>x.echo!==null).length+' échos relevés';
  board.replaceChildren();links.replaceChildren();
  for(const [x,y,live] of a.pairs){
   const [u,v]=xy(x),[w,z]=xy(y);
   links.append(sv('line',{x1:u*100+50,y1:v*100+50,x2:w*100+50,y2:z*100+50,'data-live':live}));
  }
  for(let i=0;i<49;i++){
   const k=i===m.base?'base':m.targets.includes(i)?'target':i===m.echo?'echo':m.high.includes(i)?'high':m.sites.includes(i)?'relay':m.wall.includes(i)?'wall':m.storm.includes(i)?'storm':'empty';
   const site=k==='relay'||k==='high',el=document.createElement(site?'button':'span');
   const [x,y]=xy(i),active=site?chosen.includes(i):k==='base'||(k==='target'&&a.active[m.targets.indexOf(i)])||(k==='echo'&&a.echo&&!phase);
   const inner=document.createElement('i');inner.textContent=site&&active?'◆':glyph[k];inner.setAttribute('aria-hidden','true');
   el.dataset.kind=k;el.dataset.power=active;el.className='signal-tile';el.append(inner);
   if(site){
    el.type='button';el.dataset.pad=i;el.setAttribute('aria-label',kind[k]+' '+letters[x]+(y+1)+(k==='high'?' · deux unités':' · une unité'));
    el.setAttribute('aria-pressed',String(active));el.addEventListener('click',()=>{
     if(toggle(st,i)){save();say('');draw(i);}
     else say('Budget de balises atteint. Retire une balise pour libérer de l’énergie.');
    });
   }else if(k!=='empty'){el.setAttribute('role','img');el.setAttribute('aria-label',kind[k]+' '+letters[x]+(y+1)+(k==='target'?(active?' · reliée':' · non reliée'):'') );}
   else el.setAttribute('aria-hidden','true');
   board.append(el);
  }
  for(const [i,t] of [...archive.children].entries()){
   t.disabled=i>unlocked(st);t.setAttribute('aria-current',i===st.index?'step':'false');t.dataset.medal=st.records[i]?.cost===maps[i].best;
   t.querySelector('small').textContent=st.records[i]?'Record : '+st.records[i].cost+' unités'+(st.records[i].echo?' · écho':''):i<=unlocked(st)?'Disponible':'Verrouillé';
  }
  stateFocus(focus);
 }
 const go=i=>{if(select(st,i)){phase=0;save();say('');draw();$('signal-picker').open=false;$('signal-title').focus();}};
 maps.forEach((m,i)=>{
  const b=document.createElement('button');b.type='button';b.className='button subtle';b.textContent=(i+1)+'. '+m.name;b.append(document.createElement('small'));b.onclick=()=>go(i);archive.append(b);
 });
 $('signal-open').onclick=()=>{
  if(!canEdit()||!read().voyage.left)return;
  if(!opened&&st.records[st.index]&&st.index<unlocked(st))st.index=unlocked(st);
  opened=true;phase=0;draw();dialog.showModal();$('signal-title').focus();
 };
 $('signal-close').onclick=()=>dialog.close();
 $('signal-phase-clear').onclick=()=>{phase=0;draw();};
 $('signal-phase-surge').onclick=()=>{phase=1;draw();};
 $('signal-reset').onclick=()=>{st.plans[st.index]=[];save();say('Balises reprises. Ton record est conservé.');draw();};
 $('signal-next').onclick=()=>go(st.index+1);
 function playEnd(){
  end.dataset.play='false';if(dialog.open)dialog.close();end.showModal();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(end.open)end.dataset.play='true';}));
 }
 $('signal-install').onclick=()=>{
  if(!canEdit()||!read().voyage.left)return;
  const before=clearCount(st),done=confirmSignal(st);if(!done)return;
  save();draw();
  const suffix=done.medal?' Plan optimal.':' Tu peux rejouer le secteur pour optimiser le coût.';
  say((done.first?'Secteur relié.':'Réseau vérifié.')+suffix+(done.echo?' Trace animale ajoutée au carnet.':''));
  if(done.finished&&before<maps.length)playEnd();
  else if(done.first&&!$('signal-next').hidden)$('signal-next').focus();
 };
 $('signal-purchase').onclick=()=>{
  if(read().signalColor||!canEdit()||read().stock<4)return;
  read().stock-=4;read().signalColor=true;st.amber=true;saveOps();save();say('Verre ambré fabriqué. La portée des balises ne change pas.');draw();
 };
 $('signal-tint').onclick=()=>{if(!read().signalColor)return;st.amber=!st.amber;save();draw();};
 $('signal-finish-replay').onclick=playEnd;$('signal-victory').onclick=playEnd;
 $('refuge-close').onclick=()=>end.close();
 dialog.addEventListener('close',()=>{refresh(true);$('vespera-stock').textContent=read().stock+' unités de cristal en réserve · '+read().trips+' retours de terrain';$('signal-open').focus();});
 end.addEventListener('close',()=>{refresh(true);$('signal-open').focus();});
 return refresh;
}
