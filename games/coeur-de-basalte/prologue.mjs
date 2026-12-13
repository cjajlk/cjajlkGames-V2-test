export function bindPrologue({first,allow,onDismiss}){
 const D=document.getElementById('prologue');
 const film=document.getElementById('prologue-film'), play=document.getElementById('play-prologue'), go=document.getElementById('go-prologue'), status=document.getElementById('prologue-status');
 const opener=document.getElementById('open-prologue'), key='coeur-de-basalte.prologue.v1';
 let initial=false,shown=false;
 const seen=()=>{try{return localStorage.getItem(key)==='vu';}catch{return shown;}};
 const say=(message)=>{status.textContent=message;status.hidden=!message;};
 function open(isFirst){
  if(!allow()||D.open)return;
  initial=isFirst;
  go.textContent=isFirst?'Partir en expédition':'Revenir au jeu';
  say('');D.showModal();play.focus();
 }
 play.addEventListener('click',async()=>{
  if(!film.getAttribute('src')){
   const src=film.dataset.source;film.setAttribute('src',src);film.controls=true;
  }else if(film.ended)film.currentTime=0;
  try{await film.play();say('');}catch{say('Le film ne peut pas se lancer ici. La mission reste jouable.');}
 });
 film.addEventListener('ended',()=>{say('Objectif : extraire les cœurs intacts puis les rapporter à la station.');if(D.open)go.focus();});
 film.addEventListener('error',()=>say('La vidéo n’est pas disponible sur ce navigateur. Tu peux continuer la mission.'));
 function remember(){shown=true;try{localStorage.setItem(key,'vu');}catch{}}
 go.addEventListener('click',()=>{remember();D.close();});
 D.addEventListener('cancel',remember);
 D.addEventListener('close',()=>{
  film.pause();if(film.currentTime)film.currentTime=0;
  remember();
  if(initial)onDismiss();else opener.focus();
 });
 opener.addEventListener('click',()=>open(false));
 if(first&&!seen())open(true);
}
