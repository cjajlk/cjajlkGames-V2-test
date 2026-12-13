import {REACTOR,BATTERY,powerReactor,installBattery,installBit,BIT_CRYSTAL,BIT_ICE} from './contracts.mjs?v=11';
export function bindHangar({read,canEdit,save,repaint,announce}){
 const el=id=>document.getElementById(id);
 function update(visible){
  const o=read();
  el('hangar').hidden=!visible;
  if(!visible)return;
  el('hangar').dataset.power=String(o.powered);
  el('hangar').dataset.battery=String(o.battery);
  el('hangar-energy').textContent=o.powered?'En service · route de Nivéa ouverte':o.stock+' en réserve / '+REACTOR+' requis';
  el('hangar-cell').textContent=o.battery?'Posée · réseau de bord actif':!o.powered?'Destination à localiser':o.ice+' en réserve / '+BATTERY+' requis';
  el('hangar-phase').textContent=o.battery?'Énergie rétablie à bord. La coque et les vivres restent à préparer.':o.powered?'La station est alimentée. Cap sur Nivéa pour fabriquer la batterie du vaisseau.':'Le vaisseau de l’équipage ne peut pas décoller. Réalimente d’abord le réacteur de la station.';
  el('reactor-install').hidden=o.powered;
  el('reactor-install').disabled=!canEdit()||o.stock<REACTOR;
  el('battery-install').hidden=o.battery||!o.powered;
  el('battery-install').disabled=!canEdit()||o.ice<BATTERY;
  el('nivea-contracts').hidden=!o.powered;
  el('navette-upgrade').hidden=!o.battery;
  el('bit-install').hidden=o.bit;
  el('bit-install').disabled=!canEdit()||o.stock<BIT_CRYSTAL||o.ice<BIT_ICE;
  el('bit-note').textContent=o.bit?'Monté · accès au filon profond de Nivéa':o.stock+' / '+BIT_CRYSTAL+' cristaux · '+o.ice+' / '+BIT_ICE+' conducteur';
 }
 for(const [id,action,report] of [
  ['reactor-install',powerReactor,'Réacteur rallumé. La carte révèle Nivéa : ta navette peut y accéder.'],
  ['battery-install',installBattery,'Batterie installée. Les lumières de bord du grand vaisseau se rallument.'],
  ['bit-install',installBit,'Tête renforcée montée sur la navette. Un filon profond est maintenant accessible sur Nivéa.']
 ])el(id).addEventListener('click',()=>{
  if(!canEdit()||!action(read()))return;
  save();repaint();announce(report);el('hangar-title').focus();
 });
 return update;
}
