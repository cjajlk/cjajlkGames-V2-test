
import {labels,N,AXES,valid,onLine,encode,safeSuggestion,cell} from './core.mjs';
import {createScene} from './scene.mjs?v=3';
import {routes,newSector,possible,touches,extractionAllowed,useSector} from './expedition.mjs?v=4';
import {bindPrologue} from './prologue.mjs';
import {LIMIT,CALIBRATION,contracts,cleanOps,calibrate,depart,measurements,selectProspect,actOnProspect,loadCargo,deposit} from './contracts.mjs?v=11';
import {bindHangar} from './hangar.mjs?v=11';
import {bindVoyage} from './voyage-ui.mjs?v=11';
import {bindSignals} from './signal-ui.mjs?v=11';
import {bindHub} from './hub.mjs?v=1';
import {suggested} from './expedition.mjs?v=4';
const $=id=>document.getElementById(id),views=[...document.querySelectorAll('[data-view]')],tools=[...document.querySelectorAll('[data-tool]')];
const missionKey='coeur-de-basalte.expedition.v1', routesKey='coeur-de-basalte.expeditions.v2';
function cleanCampaign(s,route){
 const done=Number.isInteger(s?.done)&&s.done>=0&&s.done<=3?s.done:0;
 const lit=done===3&&s?.lit===true;
 return {done,lit,cleared:lit||s?.cleared===true,best:routes[route].sectors.map((c,i)=>{
  const n=s?.best?.[i];return Number.isInteger(n)&&n>=0&&n<=c.cores?n:null;
 })};
}
function loadRoutes(){
 try{const data=JSON.parse(localStorage.getItem(routesKey));if(data&&Array.isArray(data.records)){
  const records=[cleanCampaign(data.records[0],0),cleanCampaign(data.records[1],1)];
  const radar=records[0].cleared&&data.repairs?.radar===true;
  const shield=radar&&records[1].cleared&&data.repairs?.shield===true;
  return {route:data.route===1&&records[0].cleared?1:0,records,repairs:{radar,shield}};
 }}catch{}
 let legacy;try{legacy=JSON.parse(localStorage.getItem(missionKey));}catch{}
 return {route:0,records:[cleanCampaign(legacy,0),cleanCampaign(null,1)],repairs:{radar:false,shield:false}};
}
const saved=loadRoutes();
let route=saved.route,campaign=saved.records[route];
const saveCampaign=()=>{try{localStorage.setItem(routesKey,JSON.stringify(saved));}catch{}};
let si=Math.min(campaign.done,2),beacon=campaign.done===3,docked=false,flight='idle',flightTimer=0;
const cur=()=>routes[route].sectors[si];
const totalPieces=()=>cur().secret.length;
let run=newSector(si,route), view='orbit',axis='Z',u=2,v=2,depth=1,selected=false,tool='core',busy=false,active=-1,scene;
let pinned=false,actionGeneration=0,currentSample=null,pinnedSample=null;
const actions={core:'Forer cette ligne',probe:'Lancer la sonde',extract:'Extraire ici'};
const opsKey='coeur-de-basalte.vespera.v1';
let ops, pending=null;
try{
 const s=JSON.parse(localStorage.getItem(opsKey));ops=cleanOps(s?.ops);
 const p=s?.pending;if(p&&Number.isInteger(p.units)&&p.units>=0&&p.units<=6&&Number.isInteger(p.slots)&&p.slots>=0&&p.slots<=LIMIT&&(p.units>0||p.mapped===true))pending={units:p.units,slots:p.slots,mapped:p.mapped===true,ice:p.ice===true&&p.mapped!==true};
}catch{ops=cleanOps();}
const saveOps=()=>{try{localStorage.setItem(opsKey,JSON.stringify({ops,pending}));}catch{}};
let sortie=null,forage=null,story=null,report='',sortieReport='';
const survey=()=>sortie?.type==='map';
const iceTrip=()=>sortie?.type==='ice';
const updateHangar=bindHangar({read:()=>ops,canEdit:()=>docked&&flight==='idle'&&saved.repairs.shield&&!pending&&!sortie,save:saveOps,repaint,announce:s=>{$('hangar-live').textContent=s;}});
const updateVoyage=bindVoyage({read:()=>ops,save:saveOps,refreshAfterLaunch:repaint,canEdit:()=>docked&&flight==='idle'&&saved.repairs.shield&&!pending&&!sortie});
const updateSignals=bindSignals({read:()=>ops,saveOps,canEdit:()=>docked&&flight==='idle'&&saved.repairs.shield&&!pending&&!sortie});
const thermal={0:'Brouillé',1:'Adjacent',2:'Chaud',3:'Tiède',4:'Froid'};
const notify=s=>{$('status').textContent=s;};
try{scene=createScene($('render'),(i,j)=>{if(view!=='orbit'&&!busy)selectCell(i,j);});document.body.dataset.renderer='webgl';document.body.style.setProperty('--sample-rock','url('+scene.specimenTexture+')');}
catch(e){document.body.dataset.renderer='grid';$('fallback').hidden=false;$('aim-details').open=true;console.warn('3D indisponible : la grille reste accessible.');}
$('render').addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.dataset.renderer='grid';$('render').hidden=true;$('fallback').hidden=false;$('aim-details').open=true;},true);
const guideKey='coeur-de-basalte.guide.v1';
let guided=true;
try{guided=localStorage.getItem(guideKey)!=='vu';}catch{}
const rememberGuide=()=>{try{localStorage.setItem(guideKey,'vu');}catch{}};
const lessonStart={axis:'Z',u:1,v:2};
// Start with an informative but not decisive line so the lesson teaches crossing axes.
const guideNext=()=>{
 if(run.cores<1)return null;
 if(!run.entries.length&&!run.candidates.some(p=>onLine(p,lessonStart.axis,lessonStart.u,lessonStart.v)))return lessonStart;
 return safeSuggestion(run.candidates,(a,i,j)=>run.entries.some(e=>e.kind==='core'&&e.axis===a&&e.u===i&&e.v===j));
};
function aimExtraction(p){
 tool='extract';view=axis='Z';u=p[0];v=p[1];depth=N-1-p[2];$('depth').value=depth;selected=true;repaint();
}
function renderGuide(){
 const available=route===0&&si===0&&!beacon&&!docked&&!sortie;
 $('guide').hidden=!guided||!available;
 $('guide-open').hidden=guided||!available;
 $('guide-open').disabled=busy;
 if(!guided||!available)return;
 const button=$('guide-action'), close=$('guide-close'), reading=$('guide-reading');
 if(busy){button.textContent='Opération en cours…';button.disabled=true;return;}
 const samples=run.entries.filter(e=>e.kind==='core'), last=samples.at(-1), remaining=run.candidates.length;
 let step,title,copy,action,note='';
 if(run.result==='won'&&!busy){
  step='Tutoriel terminé';title='Cristal récupéré intact !';copy='Tu as trouvé le premier cœur. Il t’en reste deux à récupérer pour rallumer la balise.';action='Continuer l’expédition';
 }else if(run.result!=='active'&&!busy){
  step='Reprendre le tutoriel';title='On repart du scan';copy='Le carotteur et l’extracteur ne font pas le même travail. Le guide peut choisir la première ligne sûre pour toi.';action='Recommencer';
 }else if(remaining===1){
  step='3 / 3 · Extraire';title='Il ne reste qu’une case';copy='L’outil Extraction récupère le cristal sans le casser. Ne fore pas dans sa case.';action='Extraire le cristal';
  note='Le croisement des indices a écarté les six autres pistes.';
 }else if(last||run.entries.length){
  step='2 / 3 · Croiser les indices';title='La chaleur indique la proximité';copy='La foreuse prélève cinq morceaux, de la surface au fond. Le plus chaud est le plus proche du cristal, mais le cristal n’est pas dans cette ligne.';action=guideNext()?'Faire un autre forage sûr':'Recommencer avec le guide';
  if(last){const hot=Math.min(...last.levels),places=last.levels.flatMap((level,i)=>level===hot?[i+1]:[]);note='Plus chaud : '+(places.length===1?'morceau ':'morceaux ')+places.join(', ')+(hot===1?' (à une case du cristal)':'')+'. Il reste '+remaining+' pistes.';}
 }else{
  step='1 / 3 · Prélever';title='Cherche le cristal sans le percuter';copy='Le scan repère sept cases possibles. Pour commencer, le guide fait passer la foreuse à côté de ces cases, sans danger.';action='Faire le premier forage sûr';
 }
 $('guide-step').textContent=step;$('guide-title').textContent=title;$('guide-copy').textContent=copy;
 reading.textContent=note;reading.hidden=!note;
 const strip=$('guide-sample');strip.hidden=!last||remaining<=1||run.result!=='active';strip.replaceChildren();
 if(!strip.hidden)last.levels.forEach((value,i)=>{
  const segment=document.createElement('span');segment.textContent=String(i+1);segment.dataset.heat=value;strip.append(segment);
 });
 button.textContent=busy?'Analyse en cours…':action;button.disabled=busy;
 close.textContent=run.result==='won'&&!busy?'Fermer le tuto':'Passer le tuto';
}
$('guide-close').addEventListener('click',()=>{guided=false;rememberGuide();repaint();$('guide-open').focus();});
$('guide-open').addEventListener('click',()=>{guided=true;repaint();$('guide-action').focus();});
$('guide-action').addEventListener('click',()=>{
 if(!guided||busy)return;
 if(run.result==='won'){advance();return;}
 if(run.result!=='active'){ $('reset').click();return;}
 if(run.candidates.length===1){aimExtraction(run.candidates[0]);$('action').click();return;}
 const next=guideNext();
 if(!next){$('reset').click();return;}
 aimCore(next);$('action').click();
});
function mission(){
 const c=cur(), itinerary=routes[route];
 $('route-menu').hidden=!saved.records[0].cleared;
 for(const b of document.querySelectorAll('[data-route]')){b.disabled=busy;b.setAttribute('aria-pressed',String(+b.dataset.route===route));}
 $('mission-title').textContent=route===0?'Réactiver la balise':itinerary.name;
 $('mission-count').textContent=campaign.done+' / 3 cœurs';
 $('mission-intro').textContent=beacon?'Les trois cœurs sont à bord.':'Roche '+(si+1)+' / 3 · '+c.name+' : '+c.intro;
 for(const t of document.querySelectorAll('[data-socket]')){
  const i=+t.dataset.socket;t.dataset.earned=String(i<campaign.done);t.dataset.current=String(!beacon&&i===si);
  t.querySelector('strong').textContent=itinerary.labels[i];
  t.querySelector('small').textContent=i<campaign.done?'Récupéré':i===si?'En cours':'À trouver';
 }
 $('stage-corner').textContent=c.name+' / 5 × 5 × 5';
 $('field').hidden=$('resource-bar').hidden=(beacon||docked)&&!forage;
 $('core-budget').hidden=false;
 $('beacon').hidden=!beacon||docked||!!sortie;$('beacon').dataset.lit=String(campaign.lit);
 $('beacon-mode').textContent=campaign.lit?'SIGNAL REÇU':'CONSOLE DE RETOUR';
 $('beacon-title').textContent=campaign.lit?'Balise rallumée. Cap sur la maison !':'Il est temps de rallumer la balise';
 $('beacon-note').textContent=campaign.lit?'Tes cœurs sont en soute. Rapporte-les à la Station des Veilleurs pour remettre ses équipements en service.':'Les trois cœurs sont installés. Envoie le signal de retour.';
 $('activate-beacon').hidden=campaign.lit;$('mission-replay').hidden=!campaign.lit;
 $('beacon-record').hidden=!campaign.lit||campaign.best.some(n=>n===null);$('beacon-record').textContent='Meilleurs forages par roche : '+campaign.best.map((n,i)=>itinerary.labels[i]+' '+n).join(' · ')+'.';
 const won=run.result==='won'&&!busy&&!beacon;
 const failed=!busy&&!beacon&&(run.result==='broken'||run.result==='missed');
 $('mission-result').hidden=!won&&!failed;$('reset').hidden=won||beacon;
 if(failed){$('mission-reward').textContent=run.result==='broken'?'Cristal percuté. Tes autres cœurs restent à bord.':'Extraction manquée. Tes autres cœurs restent à bord.';$('mission-next').textContent='Reprendre ce bloc';}
 $('suggest').hidden=route!==0||si!==0;
 $('coords-toggle').textContent=si===2?'Carte du filon':'Voir les pistes';
 $('scan-label').textContent=si===2?'CARTOGRAPHIE DU FILON':'SCAN DU BLOC · SANS DANGER';
 if(won){const n=c.cores-run.cores;$('mission-reward').textContent=c.core+' récupéré · '+n+' forage'+(n===1?'':'s')+' · '+(n<=c.gold?'Médaille Or':'Médaille Argent');
 $('mission-next').textContent=si===2?'Rejoindre la balise':'Monolithe suivant';}
 updateStation();updateContracts();updateHangar(docked&&saved.repairs.shield);updateVoyage(docked&&saved.repairs.shield);updateSignals(docked&&saved.repairs.shield);farmHUD();
}
function updateContracts(){
 const available=saved.repairs.shield&&docked;
 $('vespera').hidden=!available;
 if(!available)return;
 $('vespera-stock').textContent=ops.stock+' unités de cristal en réserve · '+ops.trips+' retours de terrain';
 $('vespera-report').textContent=pending?'Une soute a été sauvegardée. Décharge-la avant de repartir.':
  report||(ops.marker?'Gisement cartographié : +2 unités au prochain retour avec du cristal.':
    ops.calibrated?'Sonde calibrée : une charge de plus par gisement en récolte.':'Aucun quota par jour. Décharge quand tu veux et repars.');
 $('farm-calibrate').hidden=ops.calibrated;
 $('farm-calibrate').disabled=ops.stock<CALIBRATION||!!pending;
 $('farm-recover').hidden=!pending;
 for(const b of document.querySelectorAll('[data-contract]'))b.disabled=!!pending||(b.dataset.contract==='map'&&ops.marker)||(b.dataset.contract==='ice'&&!ops.powered);
}
function farmHUD(){
 $('farm').hidden=!sortie;
 if(!sortie)return;
 $('mission').hidden=true;$('route-menu').hidden=true;
 $('field').hidden=!forage;$('resource-bar').hidden=!forage;
 $('core-budget').hidden=survey();
 $('farm-title').textContent=contracts[sortie.type].name;
 $('farm-explain').textContent=contracts[sortie.type].explain+(!survey()&&!iceTrip()&&ops.marker?' Gisement repéré : +2 unités si tu ramènes du cristal.':'');
 const m=measurements(sortie);
 $('farm-slots').textContent=m.slots+' / '+LIMIT+' places';
 $('farm-status').textContent=sortieReport||(forage?'Sélectionne une face puis une cellule.':'Choisis un gisement dans la zone.');
 $('farm-return').disabled=busy;
 $('farm-return').textContent=m.units?'Rentrer avec '+m.units+' unité'+(m.units===1?'':'s'):sortie.mapOK?'Rapporter le relevé':'Rentrer à la station';
 $('farm-abandon').hidden=!forage||run.result!=='active';$('farm-abandon').disabled=busy;
 const boxes=$('farm-cargo');
 if(!boxes.children.length)for(let i=0;i<LIMIT;i++)boxes.append(document.createElement('span'));
 for(const [i,el] of [...boxes.children].entries())el.dataset.packed=String(i<m.slots);
 for(const btn of $('farm-sites').children){
  const i=+btn.dataset.prospect, kind=sortie.manifest[i];
  btn.disabled=busy||sortie.seen[i]||!!(forage&&run.result==='active')||(m.slots+(kind==='large'||kind==='deep'?2:kind==='map'?0:1)>LIMIT);
  btn.setAttribute('aria-pressed',String(sortie.current===i));
  btn.querySelector('small').textContent=sortie.seen[i]?(sortie.current===i&&run.result==='active'?'En cours':'Inspecté'):(kind==='large'?'2 places · 3 unités':kind==='small'?'1 place · 1 unité':kind==='deep'?'2 places · 2 conducteurs':kind==='ice'?'1 place · 1 conducteur':'Sans prélèvement');
 }
 if(forage){
  $('reset').hidden=true;
  $('suggest').hidden=sortie.type!=='clear';
  $('stage-corner').textContent=(iceTrip()?'NIVÉA':'VESPERA')+' / 5 × 5 × 5';
  $('scan-label').textContent='SCAN DU GISEMENT · SANS DANGER';
  $('coords-toggle').textContent='Voir les pistes';
  if(survey()){
   $('scan-label').textContent='RELEVÉ · SANS PRÉLÈVEMENT';
   $('coords-toggle').textContent='Voir les signatures';
  }
 }
}
function beginContract(type){
 if(!docked||flight!=='idle'||!saved.repairs.shield||pending||(type==='map'&&ops.marker))return;
 const f=depart(ops,type);if(!f)return;
 story={run,view,axis,u,v,depth,selected,tool,active,pinned,currentSample,pinnedSample};
 sortie=f;sortieReport='';docked=false;saveOps();
 const sites=$('farm-sites');sites.replaceChildren();
 f.manifest.forEach((kind,i)=>{
  const b=document.createElement('button');b.type='button';b.className='button subtle';b.dataset.prospect=i;
  const label=document.createElement('strong');label.textContent=(kind==='map'?'Signal à identifier':kind==='deep'?'Filon profond':kind==='ice'?'Gisement gelé':kind==='large'?'Filon fragile':'Petit gisement')+(f.manifest.length>1?' '+(i+1):'');
  b.append(label,document.createElement('small'));b.addEventListener('click',()=>pickSite(i));sites.append(b);
 });
 repaint();$('farm-title').focus();
}
function pickSite(i){
 if(!sortie||busy||(forage&&run.result==='active'))return;
 const r=selectProspect(sortie,i,ops.calibrated);if(!r)return;
 forage=r;run=r;active=-1;selected=false;view='orbit';tool=survey()||iceTrip()?'probe':'core';depth=1;axis='Z';u=v=2;
 pinned=false;pinnedSample=null;$('coords-toggle').setAttribute('aria-expanded','false');$('coordinates').hidden=true;
 $('depth').value=depth;$('echo-panel').hidden=true;scene?.clear();scene?.setSector(r.prospect==='large'?'violet':iceTrip()?'givre':'ambre');
 sortieReport=survey()?'Scanne autour des signatures possibles. Quand il n’en reste qu’une, confirme le relevé.':
  iceTrip()?'Le conducteur est fragile. Croise tes sondes ou tes carottes jusqu’à ne garder qu’une piste.':r.prospect==='large'?'Deux places requises. Croise les indices brouillés sans toucher le filon.':'Un cristal intact rapporte une unité de réserve.';
 notify(sortieReport);showSample(null);history();repaint();
}
function closeContract(){
 if(!sortie||busy)return;
 const x=deposit(ops,sortie);if(!x)return;
 if(x.ice)report=x.units?'Déchargé : '+x.units+' conducteur(s) de Nivéa. Consulte le chantier du vaisseau.':'Retour de Nivéa sans cargaison.';
 else if(x.mapped)report='Gisement enrichi cartographié. La prochaine récolte ramenée vaudra +2 unités.';
 else report=x.units?'Déchargé : '+x.units+' unité'+(x.units===1?'':'s')+(x.bonus?' + 2 grâce au relevé.':'.'):'Retour sans cargaison. Tu peux reprendre un contrat tout de suite.';
 pending=null;saveOps();sortie=null;forage=null;docked=true;
 ({run,view,axis,u,v,depth,selected,tool,active,pinned,currentSample,pinnedSample}=story);
 story=null;$('depth').value=depth;$('coordinates').hidden=!pinned;$('coords-toggle').setAttribute('aria-expanded',String(pinned));
 scene?.clear();scene?.setSector(cur().tone);
 for(const e of run.entries)if(e.kind==='core')scene?.markHole(e.axis,e.u,e.v);
 $('echo-panel').hidden=true;showSample(currentSample);history();repaint();if(x.ice){$('hangar-live').textContent=report;$('hangar-title').focus();}else $('station-title').focus();
}
function fieldResult(entry){
 if(entry.missed||entry.broken){
  sortieReport='Gisement perdu. Les cristaux déjà en soute restent à bord.';notify(sortieReport);return;
 }
 if(entry.kind!=='extract'||run.result!=='won')return;
 if(!loadCargo(sortie,run))return;
 const m=measurements(sortie);
 pending={...m,mapped:sortie.mapOK,ice:iceTrip()};saveOps();
 sortieReport=sortie.mapOK?'Relevé confirmé. Rentre pour enregistrer ce gisement.':
  m.slots===LIMIT?'Cristal en soute. Soute pleine : il est temps de rentrer.':'Cristal en soute. '+m.slots+'/'+LIMIT+' places occupées ; retourne à la station ou choisis un autre gisement.';
 notify(sortieReport);
}
for(const btn of document.querySelectorAll('[data-contract]'))btn.addEventListener('click',()=>beginContract(btn.dataset.contract));
$('farm-return').addEventListener('click',closeContract);
$('farm-abandon').addEventListener('click',()=>{
 if(!forage||busy||run.result!=='active')return;
 run.result='abandoned';forage=null;sortieReport='Gisement laissé sur place. Ta cargaison est conservée.';repaint();$('farm-title').focus();
});
$('farm-calibrate').addEventListener('click',()=>{
 if(!docked||pending||!saved.repairs.shield||!calibrate(ops))return;
 report='Sonde calibrée. Elle a une charge supplémentaire pour chaque gisement de récolte.';saveOps();repaint();
});
$('farm-recover').addEventListener('click',()=>{
 if(!docked||!pending||!saved.repairs.shield||sortie)return;
 const cargo=pending.units?[{size:pending.slots,units:pending.units}]:[];
 const x=deposit(ops,{cargo,mapOK:pending.mapped,type:pending.ice?'ice':undefined,returned:false});pending=null;saveOps();
 report=x.ice?x.units+' conducteur(s) de Nivéa déchargés.':x.mapped?'Relevé sauvegardé enregistré.':x.units+' unités déchargées'+(x.bonus?' (+2 du relevé).':'.');repaint();if(x.ice){$('hangar-live').textContent=report;$('hangar-title').focus();}
});
function resetField(){
 if(sortie)return;
 run=newSector(si,route);active=-1;selected=false;view='orbit';tool='core';depth=1;axis='Z';u=v=2;
 pinned=false;pinnedSample=null;$('echo-panel').hidden=true;$('coords-toggle').setAttribute('aria-expanded','false');$('coordinates').hidden=true;
 $('depth').value=depth;scene?.clear();scene?.setSector(cur().tone);notify(cur().intro);showSample(null);history();repaint();
}
function advance(){
 if(busy||run.result!=='won'||beacon)return;
 guided=false;rememberGuide();
 if(si<2){si++;resetField();$('mission-title').focus();}
 else{beacon=true;repaint();$('activate-beacon').focus();}
}
$('mission-next').addEventListener('click',()=>{if(!busy&&(run.result==='broken'||run.result==='missed')){resetField();$('mission-title').focus();}else advance();});
$('activate-beacon').addEventListener('click',()=>{
 if(!beacon||campaign.done!==3||campaign.lit)return;
 campaign.lit=true;campaign.cleared=true;saveCampaign();repaint();$('beacon-title').focus();
});
function chooseRoute(index){
 if(busy||index===route||(index!==0&&index!==1)||!saved.records[0].cleared)return;
 saved.route=route=index;campaign=saved.records[route];si=Math.min(campaign.done,2);beacon=campaign.done===3;
 guided=false;saveCampaign();resetField();$('mission-title').focus();
}
for(const btn of document.querySelectorAll('[data-route]'))btn.addEventListener('click',()=>chooseRoute(+btn.dataset.route));
function updateStation(){
 const rehome=$('return-station');
 rehome.hidden=!beacon||!campaign.lit||docked;
 $('station').hidden=!docked;
 $('mission').hidden=docked;
 if(docked)$('route-menu').hidden=true;
 if(!docked)return;
 const radar=saved.repairs.radar,shield=saved.repairs.shield,first=saved.records[0].cleared,second=saved.records[1].cleared;
 $('station').dataset.radar=String(radar);$('station').dataset.shield=String(shield);
 $('station').dataset.flight=flight;
 $('station-actions').hidden=flight!=='idle';$('flight-skip').hidden=flight==='idle';
 $('station-status').textContent=flight==='landing'?'Retour au hangar. Alignement sur le quai…':flight==='launch'?'Décollage autorisé. Cap sur les Roches de l’ombre…':
  shield?'Station rétablie. Le radar guide les équipages et le bouclier intercepte les débris. Tes deux expéditions ont remis la base en service.':
  radar?'Le radar voit à nouveau les routes. Il a repéré les Roches de l’ombre : leurs cœurs peuvent alimenter le bouclier.':
  'Les balises t’ont ramené ici. Les cœurs que tu rapportes alimentent les modules de la station.';
 $('radar-note').textContent=radar?'En service. Les vaisseaux peuvent à nouveau se repérer autour de la station.':first?'Les trois cœurs du premier voyage sont au hangar. Branche-les pour rétablir la navigation.':'En attente des trois cœurs du premier voyage.';
 $('shield-note').textContent=shield?'Actif. La station et les vaisseaux à quai sont protégés des débris.':second?(radar?'Les trois cœurs des Roches de l’ombre sont au hangar. Branche-les pour protéger la station.':'Cœurs à bord. Rétablis le radar avant d’alimenter le bouclier.'):'En attente des cœurs des Roches de l’ombre.';
 $('install-radar').hidden=radar;$('install-radar').disabled=!first;
 $('install-shield').hidden=shield;$('install-shield').disabled=!second||!radar;
 $('station-launch').hidden=!radar||saved.records[1].lit;
 $('station-launch').textContent=saved.records[1].done>0?'Repartir vers les Roches de l’ombre':'Décoller vers les Roches de l’ombre';
}
function completeFlight(){
 if(flight==='idle')return;
 clearTimeout(flightTimer);const currentFlight=flight;flight='idle';
 if(currentFlight==='launch'){
  docked=false;
  if(route!==1)chooseRoute(1);else {repaint();$('mission-title').focus();}
 }else{repaint();$('station-title').focus();}
}
function startFlight(kind){
 if(flight!=='idle')return;
 flight=kind;repaint();$('flight-skip').focus();
 flightTimer=setTimeout(completeFlight, matchMedia('(prefers-reduced-motion: reduce)').matches?85:1650);
}
function visitStation(animate){
 if(busy||!saved.records[0].cleared||flight!=='idle')return;
 docked=true;
 if(animate)startFlight('landing');else {repaint();$('station-title').focus();}
}
$('return-station').addEventListener('click',()=>visitStation(true));
$('visit-station').addEventListener('click',()=>visitStation(false));
$('station-back').addEventListener('click',()=>{if(flight==='idle'){docked=false;repaint();if(beacon)$('beacon-title').focus();else $('mission-title').focus();}});
$('station-launch').addEventListener('click',()=>{if(docked&&saved.repairs.radar&&!saved.records[1].lit)startFlight('launch');});
$('flight-skip').addEventListener('click',completeFlight);
$('install-radar').addEventListener('click',()=>{
 if(!docked||flight!=='idle'||saved.repairs.radar||!saved.records[0].cleared)return;
 saved.repairs.radar=true;saveCampaign();repaint();
 if(!$('station-launch').hidden)$('station-launch').focus();else if(!$('install-shield').hidden&&!$('install-shield').disabled)$('install-shield').focus();else $('station-title').focus();
});
$('install-shield').addEventListener('click',()=>{
 if(!docked||flight!=='idle'||!saved.repairs.radar||saved.repairs.shield||!saved.records[1].cleared)return;
 saved.repairs.shield=true;saveCampaign();repaint();$('station-title').focus();
});

$('mission-replay').addEventListener('click',()=>{
 if(!beacon||!campaign.lit)return;
 campaign.done=0;campaign.lit=false;saveCampaign();si=0;beacon=false;guided=false;resetField();$('mission-title').focus();
});
function changeView(name,{message=true}={}){
 if(busy||(!AXES.includes(name)&&name!=='orbit'))return;
 view=name;selected=false;
 if(name!=='orbit')axis=name;
 if(message)notify(name==='orbit'?'Glisse sur le bloc pour l’observer. Choisis ensuite une face pour viser.':'Face '+axis+' verrouillée. Sélectionne une cellule sur le bloc ou dans la grille.');
 repaint();
}
function selectCell(i,j){
 if(!valid(axis,i,j)||busy||run.result!=='active')return;
 u=i;v=j;selected=true;
 if(view==='orbit')view=axis;
 repaint();
}
const countPossible=()=>possible(run);
function repaint(){
 const ready=run.result==='active'&&!busy;
 const risk=tool==='core'&&selected&&touches(run,axis,u,v);
 const invalidExtract=tool==='extract'&&selected&&(!extractionAllowed(run,cell(axis,u,v,depth))||((survey()||iceTrip())&&countPossible()>1));
 const duplicate=selected&&run.entries.some(e=>e.kind===tool&&e.axis===axis&&e.u===u&&e.v===v&&(tool!=='probe'||depth===e.depth));
 $('cores').textContent=run.cores;$('probes').textContent=run.probes;
 const count=possible(run);$('candidate-count').textContent=count;$('candidate-label').textContent=survey()?(count===1?'signature isolée':'signatures possibles'):!sortie&&si===2?(count===1?'tracé identifié':'tracés possibles'):(count===1?'piste restante':'pistes possibles');
 $('view-label').textContent=view==='orbit'?'Observation orbitale':'Face '+axis+' verrouillée';
 for(const b of views){b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.view===view));}
 for(const b of tools){b.disabled=!ready;b.hidden=survey()&&b.dataset.tool==='core';if(survey()&&b.dataset.tool==='extract')b.textContent='Valider';else if(b.dataset.tool==='extract')b.innerHTML='<span aria-hidden="true">◇</span> Extraction';b.setAttribute('aria-pressed',String(b.dataset.tool===tool));}
 const cmd=$('action');cmd.textContent=busy?'En cours…':survey()&&tool==='extract'?'Confirmer le relevé':actions[tool];
 cmd.disabled=!ready||!selected||view==='orbit'||duplicate||invalidExtract||(survey()&&tool==='core')||(!sortie&&guided&&(risk||tool==="extract"&&run.candidates.length>1))||(tool==='core'&&run.cores===0)||(tool==='probe'&&run.probes===0);
 const [a,b]=labels[axis];
 const summary=!selected?'Choisis une face puis une cellule.':axis+' · '+a+(u+1)+' · '+b+(v+1)+(tool==='core'?(duplicate?' · déjà foré':risk?' · ligne à risque':' · ligne sûre'):' · profondeur '+(depth+1))+(invalidExtract?((survey()||iceTrip()||!sortie&&si===2)&&count>1?' · cartographie incomplète':' · piste exclue'):tool==='extract'&&run.candidates.length>1?' · localisation incertaine':'');
 $('target').textContent=summary;cmd.closest('.target').classList.toggle('danger',risk||tool==='extract'&&count>1&&selected);
 $('depth-panel').hidden=tool==='core';$('depth').disabled=!ready;
 $('suggest').disabled=!ready||run.candidates.length<2||run.cores===0;
 $('coords-toggle').disabled=busy;$('reset').disabled=busy;document.querySelector('.analysis').classList.toggle('success',run.result==='won');
 $('aim-info').textContent=view==='orbit'?'Sélectionne d’abord une face.':'Choisir '+a+' et '+b+' sur la face '+axis+'.'+(tool==='core'?' Trait vert : sûr. Trait rouge : risque.':'');
 buildAim(ready);buildCoords();renderGuide();mission();renderPin();
 scene?.setView(view);scene?.setTarget(u,v,depth,tool,selected);
}
const aim=$('aim-grid');
for(let j=N-1;j>=0;j--)for(let i=0;i<N;i++){
 const node=document.createElement('button');node.type='button';node.dataset.u=i;node.dataset.v=j;
 node.addEventListener('click',()=>selectCell(i,j));aim.append(node);
}
function buildAim(ready){
 aim.hidden=view==='orbit';
 for(const btn of aim.children){
  const i=+btn.dataset.u,j=+btn.dataset.v;
  btn.textContent=labels[axis][0]+(i+1)+' '+labels[axis][1]+(j+1);
  btn.setAttribute('aria-pressed',String(selected&&u===i&&v===j));
  btn.setAttribute('aria-label',btn.textContent+(tool==='core'?(touches(run,axis,i,j)?' : risque de toucher le cristal':' : ligne sûre'):''));
  btn.disabled=!ready;
  btn.classList.toggle('safe-line',tool==='core'&&!touches(run,axis,i,j));
  btn.classList.toggle('risk-line',tool==='core'&&touches(run,axis,i,j));
  btn.classList.toggle('sampled',run.entries.some(e=>e.kind==='core'&&e.axis===axis&&e.u===i&&e.v===j));
 }
}
function buildCoords(){
 if(!pinned)return;
 const wrap=$('coordinates');wrap.replaceChildren();
 const label=document.createElement('p');label.textContent='Coordonnées X · Y · Z. Choisir une piste la place dans le viseur d’extraction.';wrap.append(label);
 if(survey())label.textContent=possible(run)>1?'Croise les scans avant de confirmer une signature.':'Signature isolée. Choisis ces coordonnées pour confirmer le relevé.';
 if(!sortie&&si===2){
  label.textContent=possible(run)>1?'Analyse le bloc pour écarter les faux tracés. Coordonnées X · Y · Z.':'Filon identifié : '+run.captured.length+'/'+totalPieces()+' morceaux récupérés. Choisis une coordonnée pour viser.';
  if(possible(run)>1){const ls=document.createElement('ol');for(const h of run.hypotheses){const row=document.createElement('li');row.textContent=h.map(p=>'('+encode(p)+')').join(' → ');ls.append(row);}wrap.append(ls);return;}
 }
 for(const p of run.candidates){
  const btn=document.createElement('button');btn.type='button';btn.textContent=encode(p);btn.disabled=busy||run.result!=='active';
  btn.addEventListener('click',()=>aimExtraction(p));wrap.append(btn);
 }
}
const sampleName=e=>'Face '+e.axis+' · '+labels[e.axis][0]+(e.u+1)+' · '+labels[e.axis][1]+(e.v+1);
const seriesDifference=e=>{
 if(!e||!Number.isInteger(e.before)||!Number.isInteger(e.after))return '';
 const n=e.before-e.after;
 return n===0?'Aucune piste écartée.':n+(survey()?(n===1?' signature écartée.':' signatures écartées.'):!sortie&&si===2?(n===1?' tracé écarté.':' tracés écartés.'):(n===1?' piste écartée.':' pistes écartées.'));
};
function renderPin(){
 $('pin-sample').hidden=!currentSample||pinnedSample===currentSample;
 $('pin-sample').disabled=busy;
 $('clear-pin').hidden=!pinnedSample;$('clear-pin').disabled=busy;
 $('compare-sample').hidden=!pinnedSample;
 if(!pinnedSample)return;
 $('compare-title').textContent='Référence · '+sampleName(pinnedSample);
 fillSegments($('compare-segments'),pinnedSample);
}
$('pin-sample').addEventListener('click',()=>{if(currentSample&&!busy){pinnedSample=currentSample;renderPin();$('clear-pin').focus();}});
$('clear-pin').addEventListener('click',()=>{if(!busy){pinnedSample=null;renderPin();$('pin-sample').focus();}});
function showEcho(e){
 const p=cell(e.axis,e.u,e.v,e.depth);
 $('echo-panel').hidden=false;$('echo-panel').dataset.echo=e.positive?'hit':'clear';
 $('echo-title').textContent=e.positive?'Écho : cristal dans le volume':'Silence : aucun cristal dans le volume';
 $('echo-volume').textContent='Zone sondée · '+p.map((x,i)=>AXES[i]+' '+Math.max(1,x)+'–'+Math.min(N,x+2)).join(' · ');
 $('echo-impact').textContent=seriesDifference(e)+' La sonde ne creuse pas et ignore le gaz.';
}
function fillSegments(panel,entry){
 panel.replaceChildren();
 for(let i=0;i<N;i++){
  const item=document.createElement('div'),chip=document.createElement('i'),count=document.createElement('strong'),level=document.createElement('small');
  item.className='sample';chip.setAttribute('aria-hidden','true');count.textContent=String(i+1);
  if(entry?.levels){item.dataset.heat=entry.levels[i];level.textContent=thermal[entry.levels[i]]||'Contact';}
  else level.textContent='—';
  item.append(chip,count,level);panel.append(item);
 }
}
function showSample(entry){
 currentSample=entry;fillSegments($('segments'),entry);
 const cores=run.entries.filter(e=>e.kind==='core');
 $('core-title').textContent=entry?'Carotte '+String(cores.indexOf(entry)+1).padStart(2,'0')+' · '+sampleName(entry):'Aucune carotte';
 $('sample-hint').textContent=entry?'Lis de 1 (surface) à 5 (fond). « Adjacent » signifie que le cristal est à une case de ce segment.':'Lecture par profondeur : froid, tiède, chaud ou adjacent.';
 if(entry)$('sample-hint').textContent+=' '+seriesDifference(entry);
 renderPin();
}
function history(){
 const box=$('entries');box.replaceChildren();
 if(!run.entries.length){const p=document.createElement('p');p.className='hint';p.textContent='Les relevés resteront consultables ici.';box.append(p);}
 for(const [i,e] of run.entries.entries()){
  const b=document.createElement('button');b.type='button';b.className='entry';b.disabled=busy;
  b.setAttribute('aria-pressed',String(active===i));
  const tag=document.createElement('span'), info=document.createElement('span'),keys=labels[e.axis];
  tag.textContent=(e.kind==='core'?'Carotte':'Sonde')+' · '+e.axis;
  info.textContent=keys[0]+(e.u+1)+' '+keys[1]+(e.v+1)+(e.kind==='probe'?' · '+(e.positive?'écho':'silence'):' · relire');
  if(e.kind==='core'){
   const profile=document.createElement('span');profile.className='mini-spectrum';profile.setAttribute('role','img');profile.setAttribute('aria-label',e.levels.map(h=>thermal[h]).join(', '));
   for(const h of e.levels){const cell=document.createElement('i');cell.dataset.heat=h;profile.append(cell);}b.append(tag,profile,info);
  }else b.append(tag,info);
  b.addEventListener('click',()=>{active=i;if(e.kind==='core')showSample(e);
    else {showEcho(e);notify(e.positive?'Écho détecté dans le volume sondé.':'Aucun écho dans ce volume.');}history();});
  box.append(b);
 }
}
for(const button of views)button.addEventListener('click',()=>changeView(button.dataset.view));
for(const button of tools)button.addEventListener('click',()=>{
 tool=button.dataset.tool;repaint();
 if(tool==='probe')notify('La sonde ne creuse pas. Choisis la profondeur du cube analysé, puis lance l’écho.');
 if(tool==='extract')notify(survey()?'Confirme la signature une fois les autres écartées.':!sortie&&si===2?'Identifie un seul tracé, puis choisis tous les morceaux dans « Carte du filon ».':'Choisis la cellule du cristal. « Voir les pistes » permet de retrouver les coordonnées restantes.');
 if(tool==='core')notify('Le carotteur traverse la ligne. Évite les lignes à risque tant que tu n’as pas éliminé les mauvaises pistes.');
});
$('depth').addEventListener('change',()=>{depth=+$('depth').value;repaint();});
$('coords-toggle').addEventListener('click',()=>{pinned=!pinned;$('coords-toggle').setAttribute('aria-expanded',String(pinned));$('coordinates').hidden=!pinned;buildCoords();});
$('suggest').addEventListener('click',()=>{
 const next=sortie?suggested(run):safeSuggestion(run.candidates,(a,u,v)=>run.entries.some(e=>e.kind==='core'&&e.axis===a&&e.u===u&&e.v===v));
 if(!next){notify('Plus de ligne sûre qui apporte un nouvel indice. Essaie la sonde ou compare tes relevés.');return;}
 aimCore(next);
});
function aimCore(next){
 tool='core';view=axis=next.axis;u=next.u;v=next.v;selected=true;
 notify('Ligne sûre sélectionnée. Elle ne contient aucune piste actuelle et son échantillon peut les départager.');repaint();
}
$('reset').addEventListener('click',()=>{
 if(busy)return;
 resetField();
});
$('action').addEventListener('click',()=>{
 if(busy||!selected||view==='orbit'||$('action').disabled)return;
 const before=possible(run);
 const entry=sortie?actOnProspect(run,tool,axis,u,v,depth):useSector(run,tool,axis,u,v,depth);
 if(!entry)return;
 if(entry.error){notify(entry.error);repaint();return;}
 if(!entry.broken&&!entry.missed&&entry.kind!=='extract'){entry.before=before;entry.after=possible(run);}
 const ticket=++actionGeneration;
 function finish(){
  if(!busy||ticket!==actionGeneration)return;
  busy=false;
  if(entry.broken){scene?.markHole(axis,u,v,true);notify('Cristal percuté. Le forage a traversé sa cellule. Reprends le bloc et cherche une ligne sûre.');}
  else if(entry.missed)notify('Extraction manquée. Ce volume ne contenait pas le cristal : reprends le bloc et croise les relevés.');
  else if(entry.kind==='extract'&&sortie){if(!survey())scene?.extract(axis,u,v);}
  else if(entry.kind==='extract'){
   scene?.extract(axis,u,v);
   if(run.result==='won'){
    const n=cur().cores-run.cores,p=campaign.best[si];campaign.best[si]=p===null?n:Math.min(p,n);
    campaign.done=Math.max(campaign.done,si+1);saveCampaign();notify(cur().core+' extrait intact !');
   }else{selected=false;notify('Morceau intact. Il en reste '+entry.remaining+' dans le filon.');}
  }
  else{
   active=run.entries.length-1;
   if(entry.kind==='core'){scene?.markHole(entry.axis,entry.u,entry.v);showSample(entry);notify('Carotte analysée : '+possible(run)+(si===2?(possible(run)===1?' tracé identifié. Ouvre la carte pour extraire tous les morceaux.':' tracés possibles.'):(possible(run)===1?' piste restante. Tu peux viser l’extraction.':' pistes restantes.')));}
   else {showEcho(entry);notify((entry.positive?'Écho détecté.':'Aucun écho dans ce volume.')+' '+possible(run)+(survey()?' signature(s) possible(s).':!sortie&&si===2?' tracé(s) possible(s).':(possible(run)===1?' piste restante.':' pistes restantes.')));}
  }
  if(sortie)fieldResult(entry);
  history();repaint();
  if(sortie&&run.result!=='active'){$('farm-title').focus();}
 }
 busy=true;repaint();history();
 notify(entry.kind==='extract'&&survey()?'Validation du relevé…':entry.kind==='core'||entry.broken?'La foreuse prélève la ligne…':entry.kind==='probe'?'La sonde analyse le volume…':'Extraction en cours…');
 if(scene&&document.body.dataset.renderer==='webgl')scene.animate(axis,u,v,entry.broken?'core':survey()&&entry.kind==='extract'?'probe':entry.kind,finish);
 else setTimeout(finish,230);
 setTimeout(finish,1500);
});
scene?.setSector(cur().tone);if(beacon||si!==0||route!==0)guided=false;notify(cur().intro);showSample(null);history();repaint();

bindPrologue({first:!saved.records[0].cleared&&saved.records[0].done===0,allow:()=>!busy&&flight==='idle',onDismiss:()=>{const el=$('guide-action');if(!$('guide').hidden)el.focus();else $('mission-title').focus();}});

bindHub(()=>{
 if(document.querySelector('dialog[open]:not(#signals-dialog):not(#voyage-field)'))return null;
 if($('signals-dialog').open)return 'survey';
 if($('voyage-field').open)return 'terrain';
 return !docked&&run.result==='active'&&(sortie?!!forage:!beacon)?'rock':null;
});
