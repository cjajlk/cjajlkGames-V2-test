/* Deterministic optical board. E, S, W, N; 0 = /, 1 = \. */
(() => {
  'use strict';
  const normal = [
    { name:"La veilleuse", region:"Anse des Brumes", intro:"La barque attend derrière la brume. Fais pivoter le miroir pour éclairer le phare.", source:[0,4,0], goal:[3,1], mirrors:[[3,4,1]], rocks:[[1,1],[4,2],[5,4]], buoys:[] },
    { name:"Deux reflets", region:"Anse des Brumes", intro:"Le faisceau doit changer deux fois de direction pour atteindre la lanterne.", source:[0,4,0], goal:[5,2], mirrors:[[2,4,1],[2,2,1],[4,5,0]], rocks:[[0,1],[4,1],[5,4]], buoys:[] },
    { name:"La première balise", region:"Côte d’Opale", intro:"Éclaire la balise en chemin. Elle indique à la barque un passage sûr.", source:[0,5,0], goal:[1,3], mirrors:[[4,5,1],[4,1,0],[1,1,1],[3,3,0]], rocks:[[2,3],[5,1],[5,4]], buoys:[[4,3]] },
    { name:"Le chenal du nord", region:"Côte d’Opale", intro:"La mer se resserre. Une balise protège le chenal entre les récifs.", source:[5,4,2], goal:[5,2], mirrors:[[2,4,0],[2,0,1],[5,0,0],[4,3,1],[1,1,0]], rocks:[[4,4+1],[5,3],[1,3],[0,0]], buoys:[[3,0]] },
    { name:"La double veille", region:"Archipel du Large", intro:"Deux balises doivent briller avant que le phare puisse guider la barque.", source:[0,1,0], goal:[3,2], mirrors:[[1,1,0],[1,5,0],[5,5,1],[5,2,0],[3,0,1],[4,3,0]], rocks:[[0,3],[2,2],[4,4]], buoys:[[1,3],[3,5]] },
    { name:"Le dernier passage", region:"Archipel du Large", intro:"Allume les trois balises pour ramener la barque à travers l’archipel.", source:[0,5,0], goal:[4,3], mirrors:[[2,5,1],[2,2,1],[5,2,1],[5,0,0],[1,0,1],[1,3,0],[4,4,1],[0,2,0]], rocks:[[4,1],[0,3],[3,4]], buoys:[[3,2],[3,0],[2,3]] }
  ];
  const SIZE=6, k=(x,y)=>x+','+y;
  const DX=[1,0,-1,0], DY=[0,1,0,-1], REFLECT=[[3,2,1,0],[1,0,3,2]];
  const initial=l=>l.mirrors.map(m=>m[2]);
  function trace(l, state, choose = null) {
    let [x,y,d]=l.source;
    const size=l.size||SIZE;
    const points=[[x+.5,y+.5]], seen=new Set(), lit=new Set();
    const mirror=new Map(l.mirrors.map(([a,b],i)=>[k(a,b),i]));
    const reefs=new Set(l.rocks.map(c=>k(...c))), buoys=new Set(l.buoys.map(c=>k(...c)));
    for(let i=0;i<size*size*4+1;i++){
      const tag=k(x,y)+','+d;
      if(seen.has(tag))return {points,lit,reason:'loop'};
      seen.add(tag);x+=DX[d];y+=DY[d];
      if(x<0||y<0||x>=size||y>=size){points.push([Math.min(size,Math.max(0,x+.5)),Math.min(size,Math.max(0,y+.5))]);return {points,lit,reason:'lost'};}
      points.push([x+.5,y+.5]);
      const cell=k(x,y);
      if(reefs.has(cell))return {points,lit,reason:'reef'};
      if(buoys.has(cell))lit.add(cell);
      if(x===l.goal[0]&&y===l.goal[1])return {points,lit,reason:lit.size===buoys.size?'won':'unlit'};
      if(x===l.source[0]&&y===l.source[1])return {points,lit,reason:'loop'};
      if(mirror.has(cell)){
        const index=mirror.get(cell);
        if(choose?.(index))return {points,lit,reason:'choice',pick:index};
        d=REFLECT[state[index]][d];
      }
    }
    return {points,lit,reason:'loop'};
  }
  const twin=(l,i)=>l.links?.find(pair=>pair.includes(i))||null;
  function turn(l,state,i){
    for(const n of twin(l,i)||[i])state[n]^=1;
    return state;
  }
  function groups(l){
    return l.mirrors.map((_,i)=>i).filter(i=>{const g=twin(l,i);return !g||g[0]===i;});
  }
  function solutions(l, starting=null){
    if(!starting&&solutionCache.has(l))return solutionCache.get(l);
    const hits=[],placement=(starting||initial(l)).slice(), known=new Set();
    const leader=l.mirrors.map((_,i)=>twin(l,i)?.[0]??i);
    function explore(){
      const result=trace(l,placement,i=>!known.has(leader[i]));
      if(result.reason==="won"){hits.push(placement.slice());return;}
      if(result.reason!=="choice")return;
      const i=leader[result.pick];known.add(i);
      explore();turn(l,placement,i);explore();turn(l,placement,i);
      known.delete(i);
    }
    explore();if(!starting)solutionCache.set(l,hits);return hits;
  }
  const dir=(a,b)=>a[0]===b[0]?(b[1]>a[1]?1:3):(b[0]>a[0]?0:2);
  function chart(size,region,name,route,buoys=[],rocks=[],decoys=[]){
    const mirrors=route.slice(1,-1).map((cell,i)=>{
      const input=dir(route[i],cell),out=dir(cell,route[i+2]);
      const correct=REFLECT.findIndex(table=>table[input]===out);
      if(correct<0)throw Error('Demi-tour ou alignement invalide : '+name);
      return [...cell,1-correct];
    }).concat(decoys);
    const intro=buoys.length===0?'Oriente le faisceau jusqu’au phare, en évitant les récifs.':buoys.length===1?'Allume la balise en chemin avant de toucher le phare.':'Allume les '+buoys.length+' balises avant d’atteindre le phare.';
    return {size,region,name,intro,source:[...route[0],dir(route[0],route[1])],goal:route.at(-1),mirrors,rocks,buoys};
  }
  const easy=[
    chart(5,'Les Eaux calmes','Le matin bleu',[[0,3],[2,3],[2,0]],[],[[1,1],[4,4]]),
    chart(5,'Les Eaux calmes','La jetée tranquille',[[4,1],[1,1],[1,4]],[],[[3,3],[4,4]]),
    chart(5,'Les Eaux calmes','Reflet de lune',[[1,4],[1,2],[4,2]],[],[[3,4],[0,0]],[[3,1,1]]),
    chart(5,'Le Petit Estuaire','La pointe argentée',[[0,0],[3,0],[3,3],[1,3]],[],[[0,2],[4,4]]),
    chart(5,'Le Petit Estuaire','La balise du port',[[4,4],[1,4],[1,1],[4,1]],[[1,2]],[[3,2],[0,0]],[[2,3,1]]),
    chart(5,'Le Petit Estuaire','Les feux du rivage',[[0,4],[2,4],[2,1],[4,1],[4,3]],[[2,2],[4,2]],[[0,2],[3,3]],[[1,1,0]])
  ];
  const hard=[
    chart(7,'Le Détroit sombre','Le détour des brisants',[[0,6],[2,6],[2,4],[5,4],[5,1],[1,1],[1,3],[3,3]],[[2,5],[5,2],[3,1]],[[0,3],[4,5],[6,3]],[[4,2,1],[0,0,0]]),
    chart(7,'Le Détroit sombre','Les hauts récifs',[[6,6],[6,2],[3,2],[3,5],[0,5],[0,0],[4,0],[4,1],[6,1]],[[6,4],[3,3],[0,3],[2,0]],[[4,4],[2,2],[1,4]],[[5,4,0],[1,2,1]]),
    chart(7,'Le Détroit sombre','La mer de verre',[[0,2],[3,2],[3,0],[6,0],[6,6],[1,6],[1,4],[4,4],[4,5],[5,5]],[[5,0],[6,3],[2,6],[2,4]],[[5,2],[0,5],[4,2]],[[2,3,0],[5,3,1]]),
    chart(7,'Le Cap des tempêtes','Les veilleuses du cap',[[0,6],[5,6],[5,3],[2,3],[2,0],[6,0],[6,2],[4,2],[4,1],[5,1]],[[3,6],[5,4],[3,3],[2,1]],[[0,2],[3,4],[6,5]],[[1,5,0],[3,1,1]]),
    chart(7,'Le Cap des tempêtes','Les passes jumelles',[[0,0],[0,4],[3,4],[3,6],[6,6],[6,1],[2,1],[2,3],[4,3],[4,5],[5,5]],[[0,2],[1,4],[5,6],[6,4],[3,1]],[[2,5],[3,2],[5,4]],[[1,3,0],[5,2,1]]),
    chart(7,'Le Cap des tempêtes','L’ultime feu',[[0,6],[1,6],[1,2],[3,2],[3,5],[6,5],[6,0],[2,0],[2,1],[5,1],[5,4],[4,4],[4,3]],[[1,4],[3,3],[4,5],[6,2],[3,0]],[[0,3],[2,4],[4,2]],[[0,1,1]])
  ];

  function challenge(name,route,buoys,rocks,decoys,aligned,links,intro){
    const l=chart(7,'Les Eaux trompeuses',name,route,buoys,rocks,decoys);
    for(const i of aligned)l.mirrors[i][2]^=1;
    l.links=links;l.intro=intro;
    return l;
  }
  hard.push(
    challenge('Le faux passage',[[0,3],[2,3],[2,1],[5,1],[5,3],[6,3]],
      [[3,1],[5,2]],[[0,0],[4,4],[6,6]],[[2,5,1],[5,5,0],[3,4,0]],[1],[],
      'Le rayon atteint déjà le phare ! Mais il a laissé les deux balises dans le noir. Trouve le vrai passage.'),
    challenge('Les miroirs jumeaux',[[0,4],[1,4],[1,2],[3,2],[3,0],[6,0],[6,3],[5,3]],
      [[2,2],[4,0],[6,1]],[[2,5],[4,1],[0,1]],[[3,5,1],[6,5,0],[4,4,1]],[1,3],[[0,4]],
      'Tourner un miroir A fait pivoter son jumeau. Le raccourci vers le phare ne traverse pas toutes les balises.'),
    challenge('Le pacte des reflets',[[6,6],[4,6],[4,4],[1,4],[1,1],[5,1],[5,3],[2,3],[2,2],[4,2]],
      [[3,4],[1,3],[3,1],[3,3]],[[0,2],[6,1],[5,5]],[[4,0,1],[0,3,0]],[1],[[0,5],[2,6]],
      'Deux jumelages relient les miroirs A et B. Certains sont déjà bien orientés : ne tourne pas tout.'),
    challenge('Le chenal croisé',[[0,6],[1,6],[1,0],[6,0],[6,4],[3,4],[3,2],[5,2],[5,3],[2,3]],
      [[1,4],[4,0],[6,2],[4,4],[4,2]],[[2,5],[0,2],[6,6]],[[0,4,0],[4,5,1]],[0,5],[[0,5],[2,7]],
      'Le rayon doit se croiser sans changer de direction à l’intersection. Les miroirs A et B pivotent par paires.'),
    challenge('Le détroit des échos',[[6,6],[6,3],[4,3],[4,6],[1,6],[1,1],[5,1],[5,5],[2,5],[2,2],[3,2]],
      [[6,4],[4,4],[3,6],[1,2],[3,1],[3,5]],[[0,4],[6,0],[4,0]],[[1,0,1],[0,2,0]],[1,6],[[1,6],[2,7],[3,8]],
      'Les trois jumelages A, B et C se répondent. Les six balises doivent s’allumer, même après le croisement.'),
    challenge('Les sept vigies',[[0,0],[0,5],[2,5],[2,1],[6,1],[6,6],[3,6],[3,3],[5,3],[5,4],[1,4],[1,2],[4,2]],
      [[0,2],[2,3],[4,1],[6,4],[4,6],[4,3],[1,3]],[[1,6],[5,0],[6,0]],[[4,0,1],[5,5,0]],[0,5,9],[[0,5],[2,7],[3,10]],
      'Sept balises, trois jumelages et des croisements : rallume l’ensemble sans laisser une seule vigie dans la brume.')
  );


  function expertStage(name,route,buoys,rocks,decoys,aligned,links,budget){
    const l=challenge(name,route,buoys,rocks,decoys,aligned,links,
      'Éclaire toutes les balises. Les miroirs portant la même lettre tournent ensemble.');
    l.region='Les Feux de l’Extrême';l.budget=budget;
    return l;
  }
  const expert=[
    expertStage('L’ombre du cap',[[0,5],[2,5],[2,1],[5,1],[5,4],[3,4],[3,2],[6,2]],
      [[2,3],[4,1],[5,3],[4,4],[4,2]],[[0,2],[6,5],[3,6]],[[1,4,0],[4,5,1]],[1,3],[[0,4]],5),
    expertStage('Le cercle des guetteurs',[[6,0],[6,3],[4,3],[4,6],[1,6],[1,1],[3,1],[3,4],[0,4]],
      [[6,2],[4,5],[2,6],[1,3],[3,2]],[[5,4],[0,1],[2,0]],[[2,2,1],[5,1,0]],[0],[[1,5]],7),
    expertStage('La traversée à rebours',[[0,6],[3,6],[3,4],[6,4],[6,1],[2,1],[2,5],[5,5],[5,3],[0,3]],
      [[1,6],[5,4],[6,2],[4,1],[2,2],[4,5],[3,3]],[[0,1],[4,0],[6,6]],[[1,4,0],[4,2,1]],[2],[[0,5],[1,6]],5),
    expertStage('La rose des récifs',[[6,6],[6,2],[2,2],[2,5],[0,5],[0,0],[5,0],[5,4],[3,4],[3,1],[1,1]],
      [[6,4],[4,2],[2,3],[0,2],[3,0],[5,3],[4,4]],[[6,0],[4,5],[1,6]],[[1,3,1],[4,3,0]],[1],[[0,5],[2,7]],6),
    expertStage('La mer aux huit feux',[[0,2],[1,2],[1,6],[5,6],[5,4],[3,4],[3,1],[6,1],[6,5],[2,5],[2,0],[4,0]],
      [[1,4],[4,6],[4,4],[3,3],[5,1],[6,3],[4,5],[2,2]],[[5,0],[0,4],[0,6]],[[4,2,0],[0,0,1]],[3],[[0,5],[1,6],[2,9]],6),
    expertStage('Le phare de minuit',[[5,5],[4,5],[4,0],[1,0],[1,4],[0,4],[0,6],[6,6],[6,2],[3,2],[3,4],[5,4],[5,1],[2,1]],
      [[4,3],[2,0],[1,2],[0,5],[2,6],[6,3],[4,2],[5,3],[3,1]],[[0,1],[2,4],[5,0]],[[6,0,1],[2,3,0],[2,5,1]],[2],[[0,6],[1,8],[3,10]],8)
  ];


  const classicCampaigns={easy,normal,hard,expert};
  const campaigns=window.PharesArchipels||classicCampaigns;
  const titles={easy:'Facile',normal:'Normal',hard:'Difficile',expert:'Expert'};
  const solutionCache=new WeakMap();
  function boatRoute(l,state){
    const {points,reason}=trace(l,state);
    if(reason!=="won")return [];
    const path=points.map(point=>point.slice());
    const last=path.at(-1),prev=path.at(-2);
    // Dock just short of the lighthouse, on the very same lit segment.
    path[path.length-1]=[last[0]*.69+prev[0]*.31,last[1]*.69+prev[1]*.31];
    return path;
  }
  window.PharesPuzzle=Object.freeze({levels:campaigns.normal,campaigns,classicCampaigns,titles,SIZE,k,initial,trace,solutions,boatRoute,twin,turn,groups});
})();
