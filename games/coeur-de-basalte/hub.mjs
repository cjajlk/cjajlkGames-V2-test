const hub='/cjajlkGames-V2-test';
const root=hub+'/games/coeur-de-basalte/';
const exact=location.origin==='https://cjajlk.github.io'&&(location.pathname===root||location.pathname===root+'index.html');
const idleLimit=75000;
const fields={
 survey:'#signal-board button[data-pad],#signal-phase-clear,#signal-phase-surge,#signal-reset',
 terrain:'#voyage-board button,#voyage-undo',
 rock:'#field [data-view],#field [data-tool],#field [data-u],#action,#suggest,#depth,#coords-toggle,#coordinates button,#guide-action,#pin-sample,#clear-pin'
};
const resumeStops='#visit-station,#return-station,#station-back,[data-route],#mission-next,#mission-replay,#farm-return,#farm-abandon,#open-prologue,#departure-close,#voyage-pause,#voyage-drop,#voyage-submit,#signal-close,#signal-install,#signal-next,#signal-victory,#signal-sectors button,#signal-finish-replay';
export function bindHub(mode){
 if(!exact)return;
 const info=document.getElementById('basalte-hub');
 if(!info)return;
 info.hidden=false;
 const status=document.getElementById('basalte-hub-note');
 let engineReady=false,previous=null,modeAtAction=null,last=-Infinity;
 function suspend(){
  if(previous!==null){previous=null;try{window.CJEngine?.suspend?.();}catch{}}
 }
 function stop(){last=-Infinity;modeAtAction=null;suspend();}
 function active(){
  const m=mode();
  return engineReady&&!!m&&m===modeAtAction&&!document.hidden&&document.hasFocus()&&performance.now()-last<idleLimit;
 }
 function pulse(m){if(!m||document.hidden||!document.hasFocus())return;last=performance.now();modeAtAction=m;}
 window.getGameState=()=>{const running=active();return {running,paused:!running};};
 const hooks=(e)=>{
  if(!e.isTrusted||!(e.target instanceof Element))return;
  const el=e.target,m=mode();
  if(el.closest(resumeStops)||el.closest('a[href]')){stop();return;}
  if(m&&el.closest(fields[m])&&!el.closest(':disabled'))pulse(m);
 };
 document.addEventListener('click',hooks,true);
 document.addEventListener('change',hooks,true);
 document.addEventListener('pointerdown',e=>{
  if(e.isTrusted&&mode()==='rock'&&e.target instanceof Element&&e.target.closest('#render'))pulse('rock');
 },true);
 for(const name of ['blur','focus','pagehide','pageshow'])window.addEventListener(name,stop);
 document.addEventListener('visibilitychange',stop);
 const accounts=document.createElement('script');
 accounts.src=hub+'/core/cjAccount.js';accounts.dataset.universal='true';
 accounts.onerror=()=>{status.textContent='Profil du Hub indisponible. Le jeu reste jouable.';};
 accounts.onload=async()=>{
  try{
   if(!(await window.CJajlkAccount?.ready)?.ok){status.textContent='Profil du Hub indisponible. Le jeu reste jouable.';return;}
   const engine=document.createElement('script');engine.src=hub+'/core/cjEngine.js';
   engine.onload=()=>{engineReady=typeof window.CJEngine?.tick==='function';status.textContent=engineReady?'Temps actif partagé avec Mes aventures':'Suivi du Hub indisponible';};
   engine.onerror=()=>{status.textContent='Suivi du Hub indisponible';};document.head.append(engine);
  }catch{status.textContent='Profil du Hub indisponible. Le jeu reste jouable.';}
 };
 document.head.append(accounts);
 requestAnimationFrame(function tick(now){
  if(active()){
   if(previous!==null&&now-previous>0&&now-previous<=200){
    try{window.CJEngine.tick(now-previous,'basalte');}catch{stop();}
   }
   previous=now;
  }else if(previous!==null)suspend();
  requestAnimationFrame(tick);
 });
}
