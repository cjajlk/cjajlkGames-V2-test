
(() => {
  'use strict';
  const P=window.PharesPuzzle,$=id=>document.getElementById(id);
  const counts={easy:6,normal:6,hard:12,expert:6};
  if(!P||!window.PharesArchipels||Object.entries(counts).some(([m,n])=>!Array.isArray(P.campaigns[m])||P.campaigns[m].length!==n)){
    $('chapter-title').textContent='Cartes indisponibles';
    $('status').textContent='Recharge la page pour retrouver les cartes. Tes sauvegardes sont intactes.';
    document.querySelectorAll('button').forEach(button=>button.disabled=true);return;
  }

  const LEGACY='phares-oublies.progress.v1', PREVIOUS='phares-oublies.progress.v2', KEY='phares-oublies.archipels.v1';
  const canonical='https://cjajlk.github.io',hubPath='/cjajlkGames-V2-test';
  const inHub=location.origin===canonical&&new RegExp('^'+hubPath+'/games/phares/(?:index\\.html)?$').test(location.pathname);
  const modes=['easy','normal','hard','expert'], campaign=Object.fromEntries(modes.map(m=>[m,{level:0,best:{},run:null}]));
  let mode='easy',storageMessage='',archives={};
  const validMoves=v=>Number.isSafeInteger(v)&&v>=0&&v<=99999;
  function loadCampaign(data,m){
    if(!data)return;
    const dest=campaign[m], list=P.campaigns[m];
    for(let i=0;i<list.length;i++){
      if(validMoves(data.best?.[i])&&data.best[i]>0)dest.best[i]=data.best[i];else break;
    }
    if(Number.isInteger(data.level)&&data.level>=0&&data.level<=Math.min(Object.keys(dest.best).length,list.length-1))dest.level=data.level;
    const run=data.run,l=list[dest.level];
    if(run?.i===dest.level&&Array.isArray(run.state)&&run.state.length===l.mirrors.length&&run.state.every(v=>v===0||v===1)&&validMoves(run.moves)&&(!l.budget||run.moves<=l.budget)){
      if((l.links||[]).every(([a,b])=>(run.state[a]===l.mirrors[a][2])===(run.state[b]===l.mirrors[b][2]))&&(P.trace(l,run.state).reason!=='won'||dest.best[dest.level]))dest.run={i:run.i,state:run.state.slice(),moves:run.moves};
    }
  }
  const readSave=key=>{try{return JSON.parse(localStorage.getItem(key)||"null");}catch{return null;}};
  const prev=readSave(PREVIOUS),legacy=readSave(LEGACY),current=readSave(KEY);
  if(prev?.version===2&&prev.campaigns)archives=prev.campaigns;
  else if(legacy?.version===1)archives={normal:legacy};
  if(current?.version===1){
    for(const m of modes) loadCampaign(current.campaigns?.[m],m);
    if(modes.includes(current.mode))mode=current.mode;
  }
  let progress=campaign[mode],list=P.campaigns[mode],ix=progress.level,l=list[ix],state=progress.run?.state||P.initial(l),moves=progress.run?.moves||0,history=[];
  let won=P.trace(l,state).reason==='won',lastAction=-Infinity,previous=null,paused=false,marked=-1,ready=false,arriving=false,trip=0;
  const board=$('board'),cells=$('cells'),rays=$('rays'),dialog=$('over'),idxTiles=new Map();
  const modeButtons=[...document.querySelectorAll('[data-mode]')];
  const voyage=$('voyage'),ship=$('ship'),course=$('sailing-path'),landing=$('landing');

  const soundButton=$('sound-toggle'), screenButton=$('fullscreen-toggle'), optionsMessage=$('options-message');
  const audioKey='phares-oublies.audio.v1';
  const Audio=window.AudioContext||window.webkitAudioContext;
  let soundOn=true, context, master, audioReady;
  try {soundOn=localStorage.getItem(audioKey)!=='off';} catch {}
  function updateSound(){
    soundButton.setAttribute('aria-pressed',String(soundOn));
    $('sound-state').textContent=soundOn?'activé':'coupé';
    if(master&&context)master.gain.setTargetAtTime(soundOn ? .32 : 0,context.currentTime,.008);
  }
  function armAudio(){
    if(!soundOn||!Audio||document.hidden)return null;
    try{
      if(!context){
        context=new Audio();master=context.createGain();master.gain.value=.32;master.connect(context.destination);
      }
      return context.state==='running'?Promise.resolve():context.resume();
    }catch{return null;}
  }
  function tone(start,hz,duration,volume,type='sine',endHz=hz){
    const osc=context.createOscillator(), envelope=context.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,start);osc.frequency.exponentialRampToValueAtTime(endHz,start+duration);
    envelope.gain.setValueAtTime(.0001,start);envelope.gain.exponentialRampToValueAtTime(volume,start+.012);envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(envelope);envelope.connect(master);osc.start(start);osc.stop(start+duration+.01);
    osc.addEventListener('ended',()=>{osc.disconnect();envelope.disconnect();},{once:true});
  }
  function sound(kind,gesture=false){
    if(!soundOn||document.hidden||paused||dialog.open)return;
    const run=()=>{
      if(!soundOn||document.hidden||paused||dialog.open||context?.state!=='running')return;
      try{
        const t=context.currentTime+.012;
        if(kind==='mirror'){tone(t,518,.105,.13,'triangle',338);}
        if(kind==='dock'){tone(t+.075,392,.24,.14);tone(t+.195,523.25,.4,.12);tone(t+.325,659.25,.47,.075);}
      }catch{}
    };
    if(gesture)audioReady=armAudio();
    if(audioReady)audioReady.then(run).catch(()=>{});else run();
  }
  soundButton.addEventListener('click',()=>{
    soundOn=!soundOn;updateSound();
    try{localStorage.setItem(audioKey,soundOn?'on':'off');}catch{}
    if(soundOn)sound('mirror',true);
  });
  if(!Audio){soundButton.disabled=true;soundOn=false;}
  updateSound();
  function screenState(){
    const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
    screenButton.setAttribute('aria-pressed',String(active));$('screen-state').textContent=active?'Quitter le plein écran':'Plein écran';
    optionsMessage.hidden=true;
  }
  ['fullscreenchange','webkitfullscreenchange'].forEach(event=>document.addEventListener(event,screenState));
  screenButton.addEventListener('click',async ()=>{
    const root=document.documentElement;
    try{
      if(document.fullscreenElement||document.webkitFullscreenElement){
        const exit=document.exitFullscreen||document.webkitExitFullscreen;if(!exit)throw Error();await exit.call(document);
      }else{
        const enter=root.requestFullscreen||root.webkitRequestFullscreen;if(!enter||document.fullscreenEnabled===false)throw Error();await enter.call(root);
      }
      screenState();
    }catch{
      optionsMessage.textContent='Plein écran indisponible ici. Essaie d’ouvrir le jeu directement dans Chrome.';
      optionsMessage.hidden=false;
    }
  });
  screenState();

  const colors={
    mirror:'<circle cx="20" cy="20" r="15" fill="#162f3c" stroke="#88cbc4" stroke-opacity=".7"/><path d="M20 6v3m14 11h-3M20 34v-3M6 20h3" stroke="#bdded6" opacity=".8" stroke-linecap="round"/><g class="mirror-glass"><rect x="7" y="16" width="26" height="8" rx="3" fill="#d0eee4" stroke="#448a91"/><path d="M10 19h20" stroke="#fff9d6" stroke-width="2.1" stroke-linecap="round"/><path d="M10 22h20" stroke="#4b909e"/></g>',
    source:'<circle cx="20" cy="20" r="14" fill="#877348" opacity=".62"/><circle cx="20" cy="20" r="10" fill="#281f27" stroke="#ffd78d"/><path d="M20 9l2.5 8.5L31 20l-8.5 2.5L20 31l-2.5-8.5L9 20l8.5-2.5z" fill="#ffefb0"/><circle cx="20" cy="20" r="2" fill="#fffbed"/>',
    goal:'<path d="M6 35l5-5 10 2 6-2 7 6H6z" fill="#1e4555"/><path d="M14 34l3-20h7l3 20z" fill="#c8c0a3" stroke="#16313b"/><path d="M15 25h11l1 4H15z" fill="#985a4c"/><path d="M15 15h11v-6H15z" class="light" stroke="#594d43"/><path d="M14 9l7-6 7 6z" fill="#213a49"/><path d="M20 33v-5h3v5" fill="#35525b"/>',
    buoy:'<path d="M20 11l7 14-7 7-7-7z" fill="#84634d" stroke="#ddba89"/><circle cx="20" cy="12" r="4" class="light"/><path d="M8 32q5-2 9 0t9 0t7 0" fill="none" stroke="#81c6c1" stroke-opacity=".6"/>',
    reef:'<path d="M3 32l7-12 9 2 5-11 13 21z" fill="#19313e" stroke="#659395"/><path d="M10 21l8 3 6-12m3 17 10 3" fill="none" stroke="#91aaa1" opacity=".52"/><path d="M4 35h9m11 1h10" stroke="#71b1b1" opacity=".53" stroke-linecap="round"/>'
  };
  const art=type=>'<svg viewBox="0 0 40 40" aria-hidden="true">'+colors[type]+'</svg>';
  function save(){
    progress.level=ix;progress.run={i:ix,state:state.slice(),moves};
    try{localStorage.setItem(KEY,JSON.stringify({version:1,mode,campaigns:campaign}));storageMessage='';}
    catch{storageMessage=' · Sauvegarde indisponible';}
  }
  function suspend(){previous=null;try{window.CJEngine?.suspend?.();}catch{}}
  const exhausted=()=>!!l.budget&&!won&&moves>=l.budget;
  function active(){return !won&&!exhausted()&&!paused&&!dialog.open&&!document.hidden&&document.hasFocus()&&performance.now()-lastAction<75000;}
  window.getGameState=()=>({running:active(),paused:!active()});
  function action(){lastAction=performance.now();}
  if(inHub){
    const src=document.createElement('script');src.src=hubPath+'/core/cjAccount.js';src.dataset.universal='true';
    src.onload=async()=>{
      try{const account=window.CJajlkAccount;if(!account||!(await account.ready)?.ok)return;
        const engine=document.createElement('script');engine.src=hubPath+'/core/cjEngine.js';
        engine.onload=()=>{ready=!!window.CJEngine;$('build-note').textContent=ready?'Temps actif partagé avec le hub':'Suivi du hub indisponible';};
        engine.onerror=()=>{$('build-note').textContent='Suivi du hub indisponible';};
        document.head.append(engine);
      }catch{$('build-note').textContent='Suivi du hub indisponible';}
    };
    src.onerror=()=>{$('build-note').textContent='Profil du hub indisponible';};
    document.head.append(src);
  }
  for(const event of ['blur','focus','pagehide','pageshow'])window.addEventListener(event,()=>{lastAction=-Infinity;suspend();});
  document.addEventListener('visibilitychange',()=>{lastAction=-Infinity;suspend();});
  if(inHub){
    requestAnimationFrame(function tick(now){
      if(ready&&active()){
        if(previous!==null&&now-previous>0&&now-previous<=200){try{window.CJEngine.tick(now-previous,'phares');}catch{suspend();}}
        previous=now;
      }else if(previous!==null){suspend();}
      requestAnimationFrame(tick);
    });
  }

  const twinGuide=$('twin-guide'), twinLine=twinGuide.querySelector('path'), twinEnds=[...twinGuide.querySelectorAll('circle')];
  let twinTimer=0,twinTiles=[];
  function clearTwinGuide(){
    clearTimeout(twinTimer);twinGuide.setAttribute('hidden','');
    for(const node of twinTiles)node?.classList.remove('twin-signal');
    twinTiles=[];$('twin-notice').textContent='';
  }
  function showTwinGuide(i){
    const pair=P.twin(l,i);
    clearTwinGuide();
    if(!pair)return;
    const letter=String.fromCharCode(65+l.links.indexOf(pair)),step=600/(l.size||P.SIZE);
    const points=pair.map(n=>l.mirrors[n].slice(0,2).map(v=>(v+.5)*step));
    twinLine.setAttribute('d','M'+points[0].join(' ')+'L'+points[1].join(' '));
    twinEnds.forEach((c,n)=>{c.setAttribute('cx',points[n][0]);c.setAttribute('cy',points[n][1]);});
    twinTiles=pair.map(n=>idxTiles.get(P.k(...l.mirrors[n].slice(0,2))));
    for(const node of twinTiles)node?.classList.add('twin-signal');
    twinGuide.dataset.pair=letter;twinGuide.removeAttribute('hidden');
    $('twin-notice').textContent='Les deux miroirs '+letter+' pivotent ensemble.';
    twinTimer=setTimeout(clearTwinGuide,1550);
  }

  function paintBoard(){
    clearTwinGuide();cells.replaceChildren();idxTiles.clear();
    const size=l.size||P.SIZE;
    cells.style.setProperty('--size',size);
    board.setAttribute('aria-label','Plateau de '+size+' cases sur '+size);board.dataset.campaign=mode;
    modeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    board.closest('.game').classList.toggle('is-expert',mode==='expert');
    $('undo').hidden=mode==='expert';$('hint').hidden=mode==='expert';
    $('move-budget').hidden=mode!=='expert';
    const mirrorAt=new Map(l.mirrors.map(([x,y],i)=>[P.k(x,y),i]));
    const reefs=new Set(l.rocks.map(c=>P.k(...c))),buoys=new Set(l.buoys.map(c=>P.k(...c)));
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const tag=P.k(x,y), i=mirrorAt.get(tag), mirror=i!==undefined;
      const type=mirror?'mirror':tag===P.k(l.source[0],l.source[1])?'source':tag===P.k(...l.goal)?'goal':reefs.has(tag)?'reef':buoys.has(tag)?'buoy':'';
      const cell=document.createElement(mirror?'button':'div');
      cell.className='tile '+type;
      if(type)cell.innerHTML=art(type); // Only markup from locked, local constants above.
      if(mirror){
        cell.type="button";cell.dataset.mirror=String(i);cell.addEventListener("click",()=>rotate(i));
        const pair=P.twin(l,i);
        if(pair){
          cell.classList.add("linked");
          const letter=String.fromCharCode(65+l.links.indexOf(pair));cell.dataset.link=letter;
          const badge=document.createElement("span");badge.className="twin-tag";badge.textContent=letter;
          badge.setAttribute("aria-hidden","true");cell.append(badge);
        }
      }
      else cell.setAttribute('aria-hidden','true');
      idxTiles.set(tag,cell);cells.append(cell);
    }
    $('chapter-title').textContent=l.name;$('region').textContent=l.region;$('brief').textContent=l.intro;
  }
  const descriptions={lost:'Le rayon se perd dans la mer. Essaie un autre angle.',reef:'Un récif arrête le rayon.',loop:'Le rayon revient sur ses pas.',unlit:'Le phare attend : il reste des balises à éclairer.',won:'Phare rallumé. La barque est arrivée.'};
  function render(message){
    const result=P.trace(l,state), failed=exhausted();
    const step=600/(l.size||P.SIZE);
    const d=result.points.map(([x,y],i)=>(i?'L':'M')+(x*step)+' '+(y*step)).join(' ');
    for(const line of rays.querySelectorAll('path'))line.setAttribute('d',d);
    l.mirrors.forEach(([x,y],i)=>{
      const node=idxTiles.get(P.k(x,y));
      node.style.setProperty('--turn',state[i]?'45deg':'-45deg');node.classList.toggle('marked',i===marked||P.twin(l,marked)?.includes(i)===true);
      node.setAttribute('aria-label','Miroir '+(i+1)+', ligne '+(y+1)+', colonne '+(x+1)+', '+(state[i]?'incliné vers la droite en descendant':'incliné vers la droite en montant')+(node.dataset.link?' · jumelage '+node.dataset.link+', les deux miroirs pivotent ensemble':'')+'. Pivoter');
      node.disabled=won||failed;
    });
    l.buoys.forEach(c=>idxTiles.get(P.k(...c)).classList.toggle('is-lit',result.lit.has(P.k(...c))));
    idxTiles.get(P.k(...l.goal)).classList.toggle('is-lit',won);
    board.classList.toggle('won',won);board.classList.toggle('exhausted',failed);
    if(l.budget){const left=Math.max(0,l.budget-moves);$('budget-label').textContent=left+' / '+l.budget+' coups restants';$('move-budget').classList.toggle('is-low',left>0&&left<=2);$('move-budget').classList.toggle('is-empty',left===0);}
    $('restart').textContent=failed?'Réessayer':'Rejouer';
    $('signal').classList.toggle('lit',won);
    $('status').textContent=message||(failed?'Plus de coups. Réessaie cette énigme : tes records sont conservés.':arriving?'Phare rallumé. La barque approche…':won?descriptions.won:moves===0&&result.reason!=='unlit'?'Choisis un miroir pour le faire pivoter.':descriptions[result.reason])+(l.buoys.length?' · '+result.lit.size+'/'+l.buoys.length+' balises':'');
    $('undo').disabled=won||!history.length;$('hint').disabled=won;
    $('progress').textContent=P.titles[mode]+' · '+(ix+1)+' / '+list.length+' · '+moves+' mouvement'+(moves===1?'':'s')+' · '+Object.keys(progress.best).length+'/'+list.length+' rallumées'+storageMessage;
    $('next').hidden=!won||arriving;$('next').textContent=ix===list.length-1?'Ouvrir le carnet':'Traversée suivante';
  }

  function cancelTrip(){
    trip++;arriving=false;
    voyage.setAttribute('visibility','hidden');
    board.classList.remove('arrived');
  }
  function showArrival(animate){
    const token=++trip,size=l.size||P.SIZE,step=600/size;
    const points=P.boatRoute(l,state).map(p=>p.map(v=>v*step));
    const first=points[0],last=points.at(-1);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!first||!last){arriving=false;render();return;}
    // Use the same axis-aligned segments as the visible ray: turn at each mirror.
    const d=points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");
    course.setAttribute("d",d);voyage.setAttribute("visibility","visible");
    landing.setAttribute('cx',last[0]);landing.setAttribute('cy',last[1]);
    let length=course.getTotalLength(),facing=1,started=null;
    const end=()=>{
      if(trip!==token)return;
      arriving=false;board.classList.add('arrived');render();if(animate)sound('dock');
      if(animate&&!dialog.open&&document.activeElement?.tagName!=='DIALOG')$('next').focus({preventScroll:true});
    };
    const position=(t)=>{
      const p=course.getPointAtLength(length*t);
      const q=course.getPointAtLength(Math.min(length,length*t+8));
      if(Math.abs(q.x-p.x)>1)facing=q.x>p.x?1:-1;
      const tilt=(Math.abs(q.y-p.y)>2?Math.sign(q.y-p.y)*5:0);
      ship.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+tilt+') scale('+facing+' 1)');
    };
    if(!animate||reduced||!length){position(1);end();return;}
    arriving=true;position(0);render();
    const duration=Math.min(4900,Math.max(1800,points.length*155));
    requestAnimationFrame(function float(now){
      if(trip!==token)return;
      if(started===null)started=now;
      const t=Math.min(1,(now-started)/duration);
      position(t<.12?t*t/.2112:t>.88?1-(1-t)*(1-t)/.2112:(t-.06)/.88);
      if(t<1)requestAnimationFrame(float);else end();
    });
  }
  function rotate(i){
    if(won||exhausted()||paused||dialog.open)return;
    action();sound('mirror',true);history.push(i);if(history.length>256)history.shift();P.turn(l,state,i);showTwinGuide(i);moves=Math.min(99999,moves+1);marked=-1;
    won=P.trace(l,state).reason==='won';
    if(won){
      if(!progress.best[ix]||moves<progress.best[ix])progress.best[ix]=moves;
      suspend();
    }
    if(won)arriving=true;
    if(exhausted())suspend();
    save();render();
    if(won)showArrival(true);else if(exhausted())$('restart').focus({preventScroll:true});
  }
  function openLevel(i, force){
    if(!Number.isInteger(i)||i<0||i>=list.length||i>Object.keys(progress.best).length)return;
    dialog.close();paused=false;suspend();lastAction=-Infinity;
    if(i===ix&&!force)return;
    cancelTrip();ix=i;l=list[ix];state=P.initial(l);moves=0;history=[];won=false;marked=-1;
    save();paintBoard();render();cells.querySelector('button')?.focus({preventScroll:true});
  }
  $('undo').addEventListener('click',()=>{
    if(l.budget||!history.length||won||paused)return;
    action();const last=history.pop();P.turn(l,state,last);showTwinGuide(last);marked=-1;moves=Math.max(0,moves-1);save();render('Dernier mouvement annulé.');
  });
  $('hint').addEventListener('click',()=>{
    if(l.budget||won||paused)return;
    action();
    const fits=P.solutions(l,state).map(s=>P.groups(l).filter(i=>s[i]!==state[i])).sort((a,b)=>a.length-b.length);
    marked=fits[0]?.[0]??-1;
    render(marked<0?'Aucun indice nécessaire.':P.twin(l,marked)?'Essaie la paire de miroirs marquée en doré.':'Essaie le miroir '+(marked+1)+', marqué en doré.');
  });
  $('restart').addEventListener('click',()=>openLevel(ix,true));
  $('next').addEventListener('click',()=>ix===list.length-1?openSheet('map'):openLevel(ix+1,true));
  $('old-records').addEventListener('click',()=>openSheet('archive'));
  $('pause').addEventListener('click',()=>openSheet('pause'));$('map').addEventListener('click',()=>openSheet('map'));
  $('close-over').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{paused=false;lastAction=-Infinity;suspend();});
  function button(text,classes='button secondary'){
    const b=document.createElement('button');b.type='button';b.className=classes;b.textContent=text;return b;
  }
  function openSheet(panel){
    if(dialog.open)return;
    paused=true;lastAction=-Infinity;suspend();
    const body=$('sheet'), heading=$('dialog-title');body.replaceChildren();
    if(panel==='archive'){
      heading.textContent='Carnet précédent';
      const intro=document.createElement('p');intro.className='map-desc';
      intro.textContent='Les anciens parcours sont conservés à part. Les nouvelles cartes ont leurs propres records.';body.append(intro);
      let recorded=0;
      for(const m of modes){
        const scores=archives[m]?.best||{},list=P.classicCampaigns[m];
        const values=list.map((stage,i)=>[stage.name,scores[i]]).filter(([,n])=>validMoves(n)&&n>0);
        if(!values.length)continue;
        recorded+=values.length;
        const h=document.createElement('h3');h.className='archive-part-title';h.textContent=P.titles[m];
        const ul=document.createElement('ul');ul.className='old-summary';
        for(const [name,n] of values){const row=document.createElement('li');row.textContent=name+' : '+n+' coup'+(n===1?'':'s');ul.append(row);}
        body.append(h,ul);
      }
      if(!recorded){const p=document.createElement('p');p.className='map-desc';p.textContent='Aucun record des anciennes cartes privées dans ce navigateur.';body.append(p);}
    }else if(panel==='pause'){
      heading.textContent='Pause';const p=document.createElement('p');p.className='map-desc';p.textContent='Prends ton temps. Rien n’est compté pendant la pause.';
      const resume=button('Reprendre','button primary dialog-action');resume.addEventListener('click',()=>dialog.close());body.append(p,resume);
    }else{
      heading.textContent='Carnet du veilleur · '+P.titles[mode];
      const p=document.createElement('p');p.className='map-desc';p.textContent=Object.keys(progress.best).length===list.length?'Tous les phares de ce parcours brillent. Tu peux rejouer et tenter un chemin plus court.':'Rallume un phare pour ouvrir la prochaine traversée.';
      const routes=document.createElement('div');routes.className='route-list';
      list.forEach((stage,i)=>{
        const b=button((i+1)+'. '+stage.name),best=progress.best[i];
        const stamp=document.createElement('small');stamp.textContent=best?'Record : '+best:i<=Object.keys(progress.best).length?'Accessible':'Verrouillée';
        if(best)b.classList.add('complete');b.append(stamp);
        b.disabled=i>Object.keys(progress.best).length;b.addEventListener('click',()=>{if(i===ix&&!won)dialog.close();else openLevel(i,true);});routes.append(b);
      });body.append(p,routes);
    }
    dialog.showModal();
  }
  function setMode(nextMode){
    if(!modes.includes(nextMode)||mode===nextMode)return;
    save();cancelTrip();suspend();lastAction=-Infinity;paused=false;
    mode=nextMode;progress=campaign[mode];list=P.campaigns[mode];
    ix=progress.level;l=list[ix];state=progress.run?.state.slice()||P.initial(l);moves=progress.run?.moves||0;history=[];marked=-1;
    won=P.trace(l,state).reason==='won';
    save();paintBoard();render();if(won)showArrival(false);
  }
  modeButtons.forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
  paintBoard();render();if(won)showArrival(false);
})();
