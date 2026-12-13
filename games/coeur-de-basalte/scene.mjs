
import * as T from './vendor/three.module.min.js';
import {cell,N} from './core.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), STEP=.71, HALF=N*STEP/2;
const cv=p=>V(...p.map(v=>(v-(N-1)/2)*STEP));
const norm={X:V(1,0,0),Y:V(0,1,0),Z:V(0,0,1)};
const planePoint=(axis,u,v,extent=HALF)=>{const a=cv(cell(axis,u,v,0));a[axis.toLowerCase()]=extent;return a;};
let seed=7844;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const fract=t=>t-Math.floor(t), mix=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
const hash=(x,y,z=0)=>fract(Math.sin(x*127.1+y*311.7+z*79.79)*43758.5453);
function noise(x,y,z=0){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=ease(x-a),v=ease(y-b),w=ease(z-c);
 const sheet=k=>mix(mix(hash(a,b,k),hash(a+1,b,k),u),mix(hash(a,b+1,k),hash(a+1,b+1,k),u),v);
 return mix(sheet(c),sheet(c+1),w);
}
function natural(p){
 const edge=.34,clamp=x=>Math.max(-HALF+edge,Math.min(HALF-edge,x)),q=V(clamp(p.x),clamp(p.y),clamp(p.z));
 const n=p.clone().sub(q).normalize(),r=q.addScaledVector(n,edge),{x,y,z}=p;
 const big=noise(x*1.14+13,y*1.02-3,z*.91+6)-.48;
 const strata=Math.sin((y+.22*x-.14*z+noise(x*1.8+1,y*1.5,z*1.8)*.29)*14);
 const teeth=noise(x*4.4-5,y*4.6,z*4.1)-.5;
 const fine=noise(x*10.4,y*9.5+3,z*11)-.5;
 return r.addScaledVector(n,.54*big+.052*Math.pow(strata,3)+.27*teeth+.094*fine);
}
function makeTexture(){
 const canvas=document.createElement('canvas'),s=512;canvas.width=canvas.height=s;
 const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(s,s);
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
  const u=x/s,v=y/s,k=(y*s+x)*4;
  const n=noise(u*5.2+6,v*5.6+1),m=noise(u*24.5-2,v*24.9+3),grain=hash(x,y,6);
  const wav=v+.32*u+.13*noise(u*7.2,v*6.4)+.036*noise(u*33,v*26);
  const stratum=Math.sin(wav*78+m*.75)*.5+.5, vein=Math.max(0,1-Math.abs(fract(wav*4.1)-.53)/.032);
  const veinCut=noise(u*10.3,v*11.7)>.24?vein:0;
  const pores=noise(u*117,v*111),pit=pores>.61&&grain>.48?30:0;
  let base=27+n*45+m*29+grain*23+Math.pow(stratum,4)*10-pit;
  pixels.data[k]=base+veinCut*91;pixels.data[k+1]=base+3+veinCut*84;pixels.data[k+2]=base+8+veinCut*71;pixels.data[k+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const bump=new T.CanvasTexture(canvas);bump.colorSpace=T.NoColorSpace;return [tex,bump];
}
export function createScene(host,onSelect){
 const soft=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const coarse=matchMedia('(pointer:coarse)').matches;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,coarse?1.3:1.65));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color('#172630');scene.fog=new T.FogExp2('#233541',.071);
 const camera=new T.PerspectiveCamera(36,1,.1,65);
 const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');host.append(canvas);
 scene.add(new T.HemisphereLight('#d0dbe4','#383435',1.9));
 const key=new T.DirectionalLight('#f1ece2',3.9);key.position.set(-4,7,5);scene.add(key);
 const rim=new T.DirectionalLight('#92bdd9',2.05);rim.position.set(6,2,-5);scene.add(rim);
 const warm=new T.DirectionalLight('#ffc48d',1.25);warm.position.set(5,-3,4);scene.add(warm);
 const frame=new T.Group();scene.add(frame);
 const metal=new T.MeshStandardMaterial({color:'#394b55',roughness:.43,metalness:.64});
 const gunmetal=new T.MeshStandardMaterial({color:'#21323b',roughness:.51,metalness:.52});
 const steel=new T.MeshStandardMaterial({color:'#91a3ad',roughness:.3,metalness:.61});
 const brass=new T.MeshStandardMaterial({color:'#a77951',roughness:.32,metalness:.62});
 const cyan=new T.MeshStandardMaterial({color:'#70cbdc',emissive:'#6ac8dd',emissiveIntensity:1.65,roughness:.54});
 const gold=new T.MeshStandardMaterial({color:'#f5ad58',emissive:'#ffab61',emissiveIntensity:1.6,roughness:.54});
 const matte=new T.MeshStandardMaterial({color:'#162633',roughness:.87,metalness:.17});
 function mesh(parent,g,m,x=0,y=0,z=0){const item=new T.Mesh(g,m);item.position.set(x,y,z);parent.add(item);return item;}
 const ringGeo=new T.TorusGeometry(4.55,.085,7,72);
 for(const [z,r] of [[-4.3,1],[-5.65,1.15],[-7,1.27]]){
  const ring=mesh(frame,ringGeo,metal,0,0,z);ring.scale.setScalar(r);
 }
 for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2;
  for(let j=0;j<3;j++){
   const h=mesh(frame,new T.BoxGeometry(.4,.2,.39),i%4===0&&j!==1?cyan:gunmetal,Math.sin(a)*(4.51+j*.54),Math.cos(a)*(4.51+j*.54),-4.15-j*1.35);
   h.rotation.z=-a;
  }
 }
 for(const i of [-1,1]){
  const rail=mesh(frame,new T.BoxGeometry(.32,1.12,12),gunmetal,i*5.55,-4.25,-1.2);rail.rotation.z=i*.19;
  mesh(frame,new T.BoxGeometry(.08,.07,10),cyan,i*5.45,-3.69,-1.2);
 }
 const deck=mesh(frame,new T.PlaneGeometry(25,26),matte,0,-5.24,-3);deck.rotation.x=-Math.PI/2;
 const [map,bump]=makeTexture();
 const rockGeo=new T.BoxGeometry(HALF*2,HALF*2,HALF*2,coarse?39:51,coarse?39:51,coarse?39:51),rpos=rockGeo.attributes.position;
 const colors=[];
 for(let i=0;i<rpos.count;i++){
  const p=V().fromBufferAttribute(rpos,i),q=natural(p);rpos.setXYZ(i,q.x,q.y,q.z);
  const u=.72+.27*noise(p.x*3+9,p.y*3-5,p.z*3+7);colors.push(u,u*1.012,u*1.024);
 }
 rockGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));rockGeo.computeVertexNormals();
 const rock=mesh(scene,rockGeo,new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale:.14,vertexColors:true,roughness:.91,metalness:.05}));rock.name='Basalte sculpté';
 const overlay=new T.Group();scene.add(overlay);
 const gridMat=new T.LineBasicMaterial({color:'#8adedb',transparent:true,opacity:.58,depthTest:false});
 const gridGeo=new T.BufferGeometry();const grid=new T.LineSegments(gridGeo,gridMat);grid.renderOrder=5;overlay.add(grid);
 const marker=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#ffbb66',transparent:true,opacity:.95,depthTest:false}));marker.renderOrder=6;overlay.add(marker);
 const volume=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(STEP*3,STEP*3,STEP*3)),new T.LineBasicMaterial({color:'#a2e3eb',opacity:.68,transparent:true,depthTest:false}));volume.renderOrder=7;overlay.add(volume);volume.visible=false;
 const bits=new T.Group();scene.add(bits);
 const drill=new T.Group(),spindle=new T.Group();drill.add(spindle);scene.add(drill);
 function cylinder(parent,r1,r2,z,len,mat){const o=mesh(parent,new T.CylinderGeometry(r1,r2,len,24),mat,0,0,z);o.rotation.x=Math.PI/2;return o;}
 cylinder(spindle,.075,.075,.155,.31,steel);
 cylinder(spindle,.092,.057,.12,.19,brass);
 for(let i=0;i<4;i++){mesh(spindle,new T.TorusGeometry(.08,.012,6,16),gunmetal,0,0,.06+i*.05);}
 for(const [r,len,z,m] of [[.14,.18,.3,steel],[.23,.20,.47,gunmetal],[.27,.14,.62,steel],[.27,.34,.86,gunmetal],[.21,.2,1.14,metal],[.19,.41,1.41,steel],[.13,.46,1.81,gunmetal],[.16,.52,2.24,metal]])cylinder(drill,r,r,z,len,m);
 for(const z of [.49,.74,.98])mesh(drill,new T.TorusGeometry(z===.49?.232:.273,.021,7,24),z===.74?gold:brass,0,0,z);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const h=mesh(drill,new T.BoxGeometry(.05,.074,.29),i%4===0?metal:steel,Math.cos(a)*.265,Math.sin(a)*.265,.87);h.rotation.z=a;}
 const arm=mesh(drill,new T.BoxGeometry(.22,.6,1.52),gunmetal,.18,.15,2.52);arm.rotation.z=-.38;
 const cable=mesh(drill,new T.TorusGeometry(.4,.041,6,21,Math.PI),gunmetal,.13,.25,1.5);cable.rotation.y=1.18;
 const workLight=new T.PointLight('#ffbb7a',0,2,.8);scene.add(workLight);
 const chips=new T.Group();scene.add(chips);
 const chipGeo=new T.IcosahedronGeometry(.025,0),particles=[];
 for(let i=0;i<(coarse?21:40);i++){
  const material=i%7===0?gold:i%4===0?steel:metal;
  const obj=mesh(chips,chipGeo,material);obj.scale.setScalar(.52+1.4*random());
  particles.push({obj,v:V(random()-.48,random()-.42,.5+random()),phase:random(),spin:random()*8});
 }
 const crystal=new T.Group();scene.add(crystal);crystal.visible=false;
 const crystalMat=new T.MeshPhysicalMaterial({color:'#a4fff3',emissive:'#2dbae0',emissiveIntensity:1.1,roughness:.18,metalness:.18,clearcoat:1,flatShading:true});
 for(const [x,y,z,s] of [[0,0,0,1],[-.15,-.075,.06,.52],[.15,-.09,.025,.44]]){
  const obj=mesh(crystal,new T.OctahedronGeometry(.25),crystalMat,x,y,z);obj.scale.set(s*.8,s*1.45,s*.78);obj.rotation.z=.24-x;
 }
 let aiming='orbit',u=2,v=2,depth=0,mode='core',hasSelection=false,hasWon=false;
 let yaw=.76,phi=1.17, raf=0, cameraTarget=V(), pose=V(6.6,4.0,7.8),up=V(0,1,0),destUp=V(0,1,0);
 let drilling=null,brake=0,lastAction=0,disposed=false,cameraDirty=true,lastTap=null;
 let size={w:1,h:1};
 const point=(axis,u,v)=>natural(planePoint(axis,u,v));
 const axisPosition=(axis,a,b,level)=>{const p=V();if(axis==='X')p.set(level,b,a);else if(axis==='Y')p.set(a,level,b);else p.set(a,b,level);return p;};
 function updateGrid(){
  const axis=aiming==='orbit'?'X':aiming, target=norm[axis],level=HALF+.31, arr=[];
  for(let i=0;i<=N;i++){
   const v=-HALF+i*STEP;
   arr.push(...axisPosition(axis,-HALF,v,level).toArray(),...axisPosition(axis,HALF,v,level).toArray(),...axisPosition(axis,v,-HALF,level).toArray(),...axisPosition(axis,v,HALF,level).toArray());
  }
  gridGeo.setAttribute('position',new T.Float32BufferAttribute(arr,3));gridGeo.computeBoundingSphere();grid.visible=aiming!=='orbit';
  const center=planePoint(axis,u,v,level),r=STEP*.475;
  const A=axis==='X'?V(0,0,1):V(1,0,0),B=axis==='Y'?V(0,0,1):V(0,1,0);
  marker.geometry.setFromPoints([[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>center.clone().addScaledVector(A,x*r).addScaledVector(B,y*r)));
  marker.geometry.computeBoundingSphere();marker.visible=aiming!=='orbit'&&hasSelection;
  marker.material.color.set(mode==='core'?'#ffbf74':'#a3f3ff');
  volume.position.copy(cv(cell(axis,u,v,depth)));volume.visible=aiming!=='orbit'&&hasSelection&&mode==='probe';
  drill.quaternion.setFromUnitVectors(V(0,0,1),target);
  if(!drilling){
   const parked=aiming==='orbit';
   drill.position.copy(point(axis,parked?1:u,parked?3:v)).addScaledVector(target,parked ? .83 : .79);
   drill.visible=parked||mode==='core';
   workLight.position.copy(drill.position).addScaledVector(target,-.12);
   workLight.intensity=drill.visible?6:0;
  }
 }
 function updateCamera(){
  const dist=Math.max(8.7,8.6/Math.min(1,camera.aspect+.12));
  if(aiming==='orbit'){
   cameraTarget.set(Math.sin(phi)*Math.sin(yaw),Math.cos(phi),Math.sin(phi)*Math.cos(yaw)).multiplyScalar(dist+2.25);destUp.set(0,1,0);
  }else{
   cameraTarget.copy(norm[aiming]).multiplyScalar(dist);destUp.set(0,aiming==='Y'?0:1,aiming==='Y'?-1:0);
  }
  if(aiming!=='orbit'){
   pose.copy(cameraTarget);up.copy(destUp);
   camera.position.copy(pose);camera.up.copy(up);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
   cameraDirty=false;
  }else cameraDirty=true;
 }
 function queue(){if(!raf&&!document.hidden&&!disposed)raf=requestAnimationFrame(draw);}
 function draw(now){
  raf=0;if(disposed||document.hidden)return;
  if(cameraDirty){
   pose.lerp(cameraTarget,soft?1:.18);up.lerp(destUp,soft?1:.22);
   camera.position.copy(pose);camera.up.copy(up.clone().normalize());camera.lookAt(0,0,0);
   if(pose.distanceToSquared(cameraTarget)<.00015&&up.distanceToSquared(destUp)<.00015)cameraDirty=false;
  }
  if(drilling){
   const {start,duration,axis,origin,kind,finish}=drilling,t=Math.min(1,(now-start)/duration),n=norm[axis];
   const ramp=t<.43?1-ease(t/.43):t>.78?ease((t-.78)/.22):0;
   drill.position.copy(origin).addScaledVector(n,.05+ramp*.72);spindle.rotation.z=soft?0:now*.028;drill.visible=kind==='core';
   chips.visible=!soft&&kind==='core'&&t>.13&&t<.92;
   workLight.position.copy(origin).addScaledVector(n,.18);
   workLight.intensity=kind==='core'?8+Math.sin(t*Math.PI)*18:6;
   chips.position.copy(origin);chips.quaternion.copy(drill.quaternion);
   for(const p of particles){const g=fract(t*2.7+p.phase);p.obj.position.copy(p.v).multiplyScalar(g*.75);p.obj.rotation.set(g*p.spin,g*p.spin,t*p.spin);}
   if(t>=1){drilling=null;chips.visible=false;updateGrid();finish();}
  }
  if(hasWon&&now-lastAction<1600&&!soft){
   const t=Math.min(1,(now-lastAction)/1300);crystal.position.lerpVectors(crystal.userData.from,crystal.userData.to,ease(t));crystal.rotation.y=t*1.03;
  }
  renderer.render(scene,camera);
  if(cameraDirty||drilling||(hasWon&&now-lastAction<1600&&!soft))queue();
 }
 const ro=new ResizeObserver(()=>{size={w:host.clientWidth,h:host.clientHeight};if(!size.w||!size.h||disposed)return;camera.aspect=size.w/size.h;camera.updateProjectionMatrix();renderer.setSize(size.w,size.h,false);updateCamera();queue();});
 ro.observe(host);
 function select(event){
  const bounds=canvas.getBoundingClientRect(),nx=2*(event.clientX-bounds.left)/bounds.width-1,ny=1-2*(event.clientY-bounds.top)/bounds.height;
  const rc=new T.Raycaster();rc.setFromCamera(new T.Vector2(nx,ny),camera);
  const n=norm[aiming];
  const hit=rc.ray.intersectPlane(new T.Plane(n,-HALF-.31),V());
  if(!hit)return;
  const a=aiming==='X'?hit.z:hit.x,b=aiming==='Y'?hit.z:hit.y;
  if(Math.abs(a)>HALF||Math.abs(b)>HALF)return;
  onSelect(Math.floor((a+HALF)/STEP),Math.floor((b+HALF)/STEP));
 }
 canvas.addEventListener('pointerdown',e=>{if(drilling||lastTap||e.button>0)return;lastTap={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{
  if(!lastTap||e.pointerId!==lastTap.id||drilling)return;
  const dx=e.clientX-lastTap.x,dy=e.clientY-lastTap.y;
  if(Math.abs(dx)+Math.abs(dy)>4||lastTap.moved){
   lastTap.moved=true;
   if(aiming==='orbit'){yaw-=dx*.009;phi=Math.max(.31,Math.min(2.55,phi-dy*.008));updateCamera();queue();}
   lastTap.x=e.clientX;lastTap.y=e.clientY;
  }
 });
 canvas.addEventListener('pointerup',e=>{if(lastTap?.id!==e.pointerId)return;if(!lastTap.moved&&aiming!=='orbit'&&!drilling)select(e);lastTap=null;});
 canvas.addEventListener('pointercancel',()=>{lastTap=null;});
 document.addEventListener('visibilitychange',queue);
 chips.visible=false;updateGrid();updateCamera();queue();
 return {
  specimenTexture:map.image.toDataURL('image/webp',.72),
  setView(axis){aiming=axis;updateGrid();updateCamera();queue();},
  setTarget(x,y,d,tool,selected){u=x;v=y;depth=d;mode=tool;hasSelection=selected;updateGrid();queue();},
  animate(axis,u,v,kind,finish){drilling={axis,origin:point(axis,u,v),kind,start:performance.now(),duration:soft?95:kind==='core'?1120:380,finish};queue();},
  markHole(axis,u,v,broken=false){
    const p=point(axis,u,v),n=norm[axis];
    const g=new T.Group();g.position.copy(p).addScaledVector(n,.033);g.quaternion.setFromUnitVectors(V(0,0,1),n);bits.add(g);
    mesh(g,new T.CircleGeometry(broken ? .155 : .112,22),new T.MeshBasicMaterial({color:broken?'#2d1512':'#17191b',polygonOffset:true,polygonOffsetFactor:-2}));
    mesh(g,new T.TorusGeometry(broken ? .157 : .115,.018,6,20),broken?brass:metal,0,0,.013);queue();
  },
  extract(axis,u,v){const from=point(axis,u,v),n=norm[axis],to=from.clone().addScaledVector(n,1.65).add(V(0,.27,0));crystal.userData={from,to};crystal.position.copy(soft?to:from);hasWon=true;crystal.visible=true;lastAction=performance.now();queue();},
  setSector(tone){
    const pal={
     ambre:['#172630','#233541','#ffffff','#92bdd9','#ffd89c','#ef8c45'],
     givre:['#142833','#264254','#aacbdc','#62d8ef','#b3f8ff','#37b2df'],
     violet:['#221d30','#3a2c4d','#b0a7be','#c698f0','#e3c9ff','#a659eb']
    }[tone];
    if(!pal)return;
    scene.background.set(pal[0]);scene.fog.color.set(pal[1]);rock.material.color.set(pal[2]);rim.color.set(pal[3]);
    crystalMat.color.set(pal[4]);crystalMat.emissive.set(pal[5]);gridMat.color.set(pal[3]);queue();
  },
  clear(){drilling=null;for(const group of bits.children){for(const [i,obj] of group.children.entries()){obj.geometry.dispose();if(!i)obj.material.dispose();}}bits.clear();crystal.visible=hasWon=false;chips.visible=false;updateGrid();queue();}
 };
}
