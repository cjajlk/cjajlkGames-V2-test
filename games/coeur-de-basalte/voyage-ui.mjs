import {atlas,goOre,oreStats,scanLeaf,chooseLeaf} from './terrain-missions.mjs?v=10';
import {HULL,FOOD,upgrade,enter,returnVoyage,flightState,recoverFlight} from './voyage.mjs?v=10';
const names={S:'Entrée',E:'Sortie',M:'Alliage',H:'Chaleur','#':'Roche','.':'Galerie'};
const glyph={S:'▶',E:'⚑',M:'◆',H:'≈','#':'','.' :'·'};
const $=id=>document.getElementById(id);
export function bindVoyage({read,save,canEdit,refreshAfterLaunch}){
 const field=$('voyage-field'),film=$('departure-film'),port=$('flight-log');
 let active=recoverFlight(read().voyage.current),filmTimer;
 const sync=()=>{read().voyage.current=flightState(active);save();};
 const log=s=>{port.textContent=s;};
 function refresh(visible){
  const o=read(),v=o.voyage;const ok=visible&&o.battery;
  $('voyage').hidden=!ok;if(!ok)return;
  const hangar=$('hangar');hangar.dataset.hull=v.hull;hangar.dataset.pantry=v.pantry;hangar.dataset.gold=v.gold;hangar.dataset.left=v.left;
  hangar.querySelector('.ship-label').textContent=v.left?'VEILLEUR 07 · MAQUETTE DU VAISSEAU':'VEILLEUR 07 · VAISSEAU D’ÉQUIPAGE';
  hangar.querySelector('.ship-flag').textContent=v.left?'EN EXPÉDITION':v.pantry?'PRÊT AU DÉPART':'IMMOBILISÉ';
  $('hangar-phase').textContent=v.left?'Le Veilleur a quitté la station. Ta navette continue les relevés.':
   v.pantry?'Coque renforcée, soute chargée : l’équipage est prêt.':v.hull?'La coque est réparée. Reste à trouver de quoi nourrir l’équipage.':'La batterie tourne. Prochaine étape : renforcer la coque sur Ignara.';
  $('hull-count').textContent=v.hull?'Plaques fixées':v.ore+' / '+HULL+' alliages';
  $('food-count').textContent=v.pantry?'Vivres et semences à bord':!v.hull?'Accessible après la coque':v.food+' / '+FOOD+' récoltes viables';
  $('hull-install').hidden=v.hull;$('hull-install').disabled=!canEdit()||v.ore<HULL;
  $('food-install').hidden=!v.hull||v.pantry;$('food-install').disabled=!canEdit()||v.food<FOOD;
  $('vireo-mission').hidden=!v.hull;$('vireo-mission').disabled=!canEdit();$('ignara-mission').disabled=!canEdit();
  $('voyage-launch').hidden=!v.pantry||v.left;$('voyage-launch').disabled=!canEdit();
  $('voyage-replay').hidden=!v.left;
  $('voyage-resume').hidden=!active;$('voyage-resume').disabled=!canEdit();
  $('voyage-records').hidden=!v.left;
  $('campaign-record').textContent=v.sorties+' sorties de terrain · record alliages '+v.bestOre+'/4 · record cultures '+v.bestFood+'/2';
  $('atlas-count').textContent=v.medals.length+' / '+atlas.length+' distinctions';
  $('atlas-paint').disabled=v.medals.length<6||!canEdit();
  $('atlas-paint').textContent=v.gold?'Reprendre la livrée d’origine':'Équiper la livrée Cuivre stellaire · 6 distinctions';
  for(const [i,b] of [...$('atlas-list').children].entries()){
   b.dataset.won=v.medals.includes(i);b.disabled=!canEdit();b.querySelector('small').textContent=(v.medals.includes(i)?'Obtenue · ':'')+atlas[i].detail;
  }
 }
 const render=()=>refresh(true);
 const choose=(type,n)=>{
  if(!canEdit()||!read().battery)return;
  if(active){log('Sortie déjà en cours. Reprends-la ou abandonne-la avant de repartir.');return;}
  const m=enter(read().voyage,type,n);
  if(!m)return;
  active=m;sync();render();openField();
 };
 const button=(label,cls)=>{let b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;};
 for(const [n,a] of atlas.entries()){
  let b=button(a.name,'button subtle atlas-case');b.append(document.createElement('small'));
  b.addEventListener('click',()=>choose(a.type,n));$('atlas-list').append(b);
 }
 function openField(){
  if(!active)return;
  draw();if(!field.open)field.showModal();$('voyage-field-title').focus();
 }
 function draw(focus=''){
  const m=active;if(!m)return;
  const board=$('voyage-board'),isOre=m.type==='ore';
  field.dataset.theme=m.type;board.dataset.type=m.type;board.replaceChildren();
  $('voyage-field-title').textContent=m.name;
  $('voyage-destination').textContent=(isOre?'IGNARA · GALERIES VOLCANIQUES':'VIREO · HERBIER DE TERRAIN')+(m.n===null?'':' · DISTINCTION');
  if(isOre){
   const s=oreStats(m);
   $('voyage-field-rule').textContent='Pars d’une entrée ▶. Relie les cases voisines jusqu’à une sortie ⚑ avec au moins '+m.min+' alliages. Tu peux revenir en arrière avant de valider.';
   $('field-counters').textContent=s.total+'/4 alliages · '+s.steps+'/'+m.moves+' pas · '+s.heat+'/'+m.heat+' chaleur';
   $('field-legend').hidden=false;
   for(const [i,c] of m.grid.entries()){
    if(c==='#'){const wall=document.createElement('span');wall.className='mine-cell mine-wall';wall.setAttribute('aria-hidden','true');board.append(wall);continue;}
    const b=button(glyph[c],'mine-cell');b.dataset.tile=c;b.dataset.fieldKey='tile-'+i;b.dataset.path=m.path.includes(i);b.dataset.tip=m.path.at(-1)===i;
    b.setAttribute('aria-label',names[c]+' · ligne '+(Math.floor(i/7)+1)+', colonne '+(i%7+1)+(m.path.includes(i)?' · sur le tracé':''));
    b.addEventListener('click',()=>{if(goOre(m,i)){sync(); $('voyage-field-notice').textContent='';draw('tile-'+i); }else $('voyage-field-notice').textContent=m.grid[m.path.at(-1)]==='E'?'Sortie atteinte. Valide ou annule le dernier pas.':c==='E'?'Il faut au moins '+m.min+' alliages pour emprunter la sortie.':!m.path.length?'Choisis d’abord une entrée ▶.':'Case inaccessible par ce tracé. Tu peux annuler le dernier pas.';});board.append(b);
   }
   $('voyage-submit').disabled=m.grid[m.path.at(-1)]!=='E';
   $('voyage-submit').textContent='Rapporter '+s.total+' alliage'+(s.total===1?'':'s');
   $('voyage-undo').hidden=false;$('voyage-undo').disabled=!m.path.length;
  }else{
   $('voyage-field-rule').textContent='Choisis deux plants à '+m.species+', réponse '+m.tone+' et '+(m.salt?'sel présent':'sans sel')+'. '+(m.paired?'Une analyse double examine deux plants au feuillage similaire.':'Deux des quatre plants au bon feuillage conviennent : si tu as analysé trois plants au bon feuillage, déduis le quatrième.');
   $('field-counters').textContent=(m.scans-m.used)+' analyses restantes · '+m.picked.length+'/2 plants en soute';
   $('field-legend').hidden=true;$('voyage-undo').hidden=true;
   m.specimens.forEach((p,i)=>{
    const card=document.createElement('article');card.className='plant-card';card.dataset.chosen=m.picked.includes(i);
    const art=document.createElement('i');art.className='specimen';art.dataset.shape=p.type;art.dataset.sample=i%3;art.setAttribute('aria-hidden','true');
    const label=document.createElement('strong');label.textContent=p.name;
    const profile=document.createElement('small');profile.textContent=p.shape;
    const assay=document.createElement('small');assay.className='plant-assay';assay.textContent=m.seen.includes(i)?(p.color+' · '+(p.salt?'sel présent':'sans sel')):'Non analysé';
    const scan=button('Analyser','button subtle');scan.dataset.fieldKey='scan-'+i;scan.disabled=m.seen.includes(i)||m.used===m.scans;scan.setAttribute('aria-label','Analyser '+p.name);
    scan.addEventListener('click',()=>{if(scanLeaf(m,i)){sync();draw('pick-'+i);}});
    const pick=button(m.picked.includes(i)?'Retirer':'Embarquer','button subtle');pick.dataset.fieldKey='pick-'+i;pick.setAttribute('aria-label',(m.picked.includes(i)?'Retirer ':'Embarquer ')+p.name);pick.setAttribute('aria-pressed',String(m.picked.includes(i)));
    pick.disabled=!m.picked.includes(i)&&m.picked.length===2;pick.addEventListener('click',()=>{if(chooseLeaf(m,i)){sync();draw('pick-'+i);}});
    card.append(art,label,profile,assay,scan,pick);board.append(card);
   });
   $('voyage-submit').disabled=m.picked.length!==2;$('voyage-submit').textContent='Confirmer la récolte';
  }
  if(focus)board.querySelector('[data-field-key="'+focus+'"]')?.focus({preventScroll:true});
 }
 $('voyage-resume').onclick=openField;
 $('ignara-mission').onclick=()=>choose('ore',null);
 $('vireo-mission').onclick=()=>choose('leaf',null);
 $('voyage-undo').onclick=()=>{if(!active||active.type!=='ore')return;active.path.pop();sync();draw();$('voyage-field-notice').textContent='Dernier pas annulé.';};
 $('voyage-submit').onclick=()=>{
  if(!active||!canEdit())return;
  const m=active,x=returnVoyage(read().voyage,m);if(!x)return;
  active=null;sync();field.close();render();$('voyage-title').focus();
  log(m.n!==null?(x.medal?'Distinction obtenue : '+m.name+'.':'Les deux plants devaient être viables. Le dossier reste accessible.'):
   m.type==='ore'?x.gain+' alliages déposés à bord.':x.gain+'/2 plants viables déposés. Les autres sont remis dans leur milieu.');
 };
 $('voyage-pause').onclick=()=>field.close();
 $('voyage-drop').onclick=()=>{active=null;sync();field.close();render();log('Sortie abandonnée. Les réserves déjà ramenées sont intactes.');};
 field.addEventListener('close',()=>{$('voyage-field-notice').textContent='';if(active){render();$('voyage-resume').focus();}});
 function play(){
  clearTimeout(filmTimer);film.dataset.play='false';film.showModal();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(film.open)film.dataset.play='true';}));
  filmTimer=setTimeout(()=>{if(film.open)film.dataset.play='finished';},7400);
 }
 $('departure-close').onclick=()=>film.close();
 $('voyage-replay').onclick=play;
 for(const [id,type,msg] of [
  ['hull-install','hull','Plaques fixées. Les cicatrices de la coque sont couvertes. Route vers Vireo ouverte.'],
  ['food-install','pantry','Bacs de culture chargés. L’équipage attend ton autorisation de décoller.'],
  ['voyage-launch','launch','Le Veilleur est parti. L’Atlas des Veilleurs reste ouvert à la navette.'],
  ['atlas-paint','paint','Livrée de la maquette du Veilleur mise à jour.']
 ])$(id).onclick=()=>{if(!canEdit()||!read().battery||!upgrade(read().voyage,type))return;
  save();render();log(msg);$('voyage-title').focus();
  if(type==='launch'){refreshAfterLaunch?.();play();}
 };
 return refresh;
}
