/* Full SPZ world, native precision. No geometric decimation, no LOD substitution. */
(function(){
'use strict';
const {THREE,SparkRenderer,SplatMesh,OrbitControls,dyno}=XianWorld;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const damp=(a,b,rate,dt)=>lerp(a,b,1-Math.exp(-rate*dt));
const stops=[0,.24,.49,.75,1];
const shots=[
 {p:[0,.6,.15],f:[0,.6,-4],fov:49},
 {p:[-.5,.85,.8],f:[0,.5,-1.3],fov:50},
 {p:[2.5,3.6,4.8],f:[0,.3,-.3],fov:49},
 {p:[3,8.3,9.5],f:[0,.3,0],fov:47},
 {p:[0,19,.45],f:[0,.25,0],fov:50}
];
const curve=new THREE.CatmullRomCurve3(shots.map(s=>new THREE.Vector3(...s.p)),false,'centripetal');
const gaze=new THREE.CatmullRomCurve3(shots.map(s=>new THREE.Vector3(...s.f)),false,'centripetal');
let width=innerWidth,height=innerHeight,progress=0,target=0,playing=false,travel=null,clean=false,exploring=false,ready=false,failed=false;
let detailGroup,detailStats,refined=true,detailFocus=false;
let renderer,scene,camera,spark,world,orbit,lastTime=0,active=-1,resume=null;
const qualityLevels=['native','ultra','balanced'];let qualityIndex=0;
const ptr={x:0,y:0},mouse={x:0,y:0};
const skyFade=dyno.dynoFloat(0),edgeFade=dyno.dynoFloat(0),refineBlend=dyno.dynoFloat(1);
const replacementMasks=window.XIAN_REFINEMENT_REGIONS.map(([x,y,w,d,lo,hi])=>`{ vec2 delta=abs(c.xy-vec2(${x.toFixed(4)},${y.toFixed(4)})); float mask=(1.0-smoothstep(${(w-.025).toFixed(4)},${w.toFixed(4)},delta.x))*(1.0-smoothstep(${(d-.025).toFixed(4)},${d.toFixed(4)},delta.y))*smoothstep(${lo.toFixed(4)},${(lo+.03).toFixed(4)},c.z)*(1.0-smoothstep(${hi.toFixed(4)},${(hi+.04).toFixed(4)},c.z)); ${"SPLAT"}.rgba.a*=1.0-${"BLEND"}*mask; }`).join("\n");
const skyModifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>{
 const d=new dyno.Dyno({inTypes:{gsplat:dyno.Gsplat,sky:'float',edge:'float',refine:'float'},outTypes:{gsplat:dyno.Gsplat},inputs:{gsplat,sky:skyFade,edge:edgeFade,refine:refineBlend},statements:({inputs,outputs})=>dyno.unindentLines(`
  ${outputs.gsplat}=${inputs.gsplat};
  vec3 c=${outputs.gsplat}.center;
  // Reversible removal of the opaque sky shell; raw source remains intact.
  ${replacementMasks.replaceAll("SPLAT",outputs.gsplat).replaceAll("BLEND",inputs.refine)}
  float skyMask=smoothstep(1.5,2.1,c.z);
  float outerMask=smoothstep(7.1,10.0,length(c.xy));
  ${outputs.gsplat}.rgba.a*=1.0-${inputs.sky}*skyMask;
  ${outputs.gsplat}.rgba.a*=1.0-${inputs.edge}*outerMask;
 `)});return {gsplat:d.outputs.gsplat};
});
const chapters=[...document.querySelectorAll('.chapter')],rail=[...document.querySelectorAll('#rail button')];
const landmarks=[...document.querySelectorAll('[data-point]')];
const locations={bell:new THREE.Vector3(0,.35,0),drum:new THREE.Vector3(-2,.7,-.45),gate:new THREE.Vector3(.3,.6,-4)};
const projection=new THREE.Vector3();
function maxScroll(){return Math.max(1,document.documentElement.scrollHeight-innerHeight)}
function read(){target=clamp(scrollY/maxScroll())}
function pause(){playing=false;document.getElementById('play').setAttribute('aria-pressed','false');document.getElementById('play-label').textContent='自动夜行';document.getElementById('play-icon').textContent='▷'}
function setClean(value){clean=value;document.body.classList.toggle('cinema',clean);document.getElementById('clean').setAttribute('aria-pressed',String(clean));document.getElementById('clean').textContent=clean?'显示文字':'纯净画面';chapters.forEach((el,i)=>el.inert=clean||exploring||i!==active)}
function setRefined(value){refined=value;refineBlend.value=value?1:0;if(detailGroup)detailGroup.visible=value;if(world)world.updateVersion();document.getElementById("refine").textContent=value?"精修模型":"原始模型";document.getElementById("refine").setAttribute("aria-pressed",String(value));}
function setExplore(value){
 if(!ready)return;
 if(!value&&detailFocus){detailFocus=false;resize();}
 pause();travel=null;
 if(value){orbit.target.copy(gaze.getPoint(progress));orbit.enabled=true;orbit.update();resume=null;}
 else if(exploring){orbit.enabled=false;resume={p:camera.position.clone(),q:camera.quaternion.clone(),start:performance.now()};}
 exploring=value;document.body.classList.toggle('exploring',value);document.getElementById('explore').setAttribute('aria-pressed',String(value));document.getElementById('explore').textContent=value?'回到夜行':'自由环看';
 chapters.forEach((el,i)=>el.inert=clean||value||i!==active);updateHint();
}
function go(p){
 if(!ready)return;
 if(exploring)setExplore(false);pause();
 p=clamp(p);
 if(reduce){travel=null;scrollTo(0,p*maxScroll());read();progress=target;return;}
 travel={from:scrollY,to:p*maxScroll(),start:performance.now(),duration:1600+Math.abs(progress-p)*2200};
}
document.querySelectorAll('[data-go]').forEach(el=>el.addEventListener('click',()=>go(+el.dataset.go)));
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();go(0)});
document.getElementById('refine').addEventListener('click',()=>setRefined(!refined));
document.getElementById('clean').addEventListener('click',()=>setClean(!clean));
function viewDetail(){if(!ready)return;setExplore(true);detailFocus=true;resize();camera.position.set(.08,.55,-.92);camera.fov=48;camera.updateProjectionMatrix();orbit.target.set(-.51,.23,-1.67);orbit.update();}
document.getElementById('detail').addEventListener('click',viewDetail);
document.getElementById('explore').addEventListener('click',()=>setExplore(!exploring));
document.getElementById('play').addEventListener('click',()=>{
 if(!ready)return;if(playing){pause();return;}
 if(exploring)setExplore(false);travel=null;
 if(target>.998){scrollTo(0,0);read();}
 playing=true;document.getElementById('play').setAttribute('aria-pressed','true');document.getElementById('play-label').textContent='暂停夜行';document.getElementById('play-icon').textContent='Ⅱ';
});
function cancel(){travel=null;pause()}
window.addEventListener('scroll',read,{passive:true});window.addEventListener('wheel',()=>{if(!exploring)cancel()},{passive:true});window.addEventListener('touchstart',cancel,{passive:true});
window.addEventListener('keydown',e=>{
 if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))cancel();
 if(e.key==='Escape'){if(exploring)setExplore(false);if(clean)setClean(false);cancel();}
 if(e.key.toLowerCase()==='h'&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='INPUT')setClean(!clean);
});
window.addEventListener('pointermove',e=>{ptr.x=(e.clientX/width-.5)*2;ptr.y=(e.clientY/height-.5)*2},{passive:true});
function updateHint(){document.getElementById('hint').textContent=exploring?'拖动环看 · 滚轮缩放':active===4?'向上滚动，回到长街':'向下滚动，走入夜色'}
function renderRatio(){
 const dpr=devicePixelRatio||1;
 if(detailFocus)return Math.min(3,Math.max(2,dpr*1.75));
 if(qualityIndex===1)return Math.min(3,Math.max(2,dpr*1.75));
 if(qualityIndex===2)return Math.min(1.25,dpr);
 return Math.min(2,Math.max(1.5,dpr));
}
function resize(){
 width=innerWidth;height=innerHeight;travel=null;read();
 if(!renderer)return;
 renderer.setPixelRatio(renderRatio());renderer.setSize(width,height);
 camera.aspect=width/height;camera.clearViewOffset();
 if(width>760)camera.setViewOffset(width,height,-width*.105,0,width,height);
 camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize,{passive:true});
document.getElementById('quality').addEventListener('click',()=>{
 qualityIndex=(qualityIndex+1)%3;document.getElementById('quality').textContent=['原精度','超清','省电'][qualityIndex];
 document.getElementById('quality').title=['全点数 / 高精度坐标 / 1.5–2 倍渲染','全点数 / 高精度坐标 / 2–3 倍渲染','全点数 / 高精度坐标 / 较低渲染分辨率'][qualityIndex];resize();
});
function cameraFrame(p,dt,now){
 let seg=3;for(let i=0;i<4;i++)if(p<stops[i+1]){seg=i;break;}
 const u=clamp((p-stops[seg])/(stops[seg+1]-stops[seg])),t=(seg+u)/4;
 if(!exploring){
  const cp=curve.getPoint(t),cf=gaze.getPoint(t);
  mouse.x=damp(mouse.x,ptr.x,3,dt);mouse.y=damp(mouse.y,ptr.y,3,dt);
  const sway=reduce?0:(1-smooth(.5,.9,p));cp.x+=mouse.x*.018*sway;cp.y-=mouse.y*.009*sway;
  camera.position.copy(cp);camera.lookAt(cf);
  camera.fov=lerp(shots[seg].fov,shots[seg+1].fov,smooth(0,1,u))*(width<height?1.2:1);
  if(resume){const k=smooth(0,1,clamp((now-resume.start)/1400));camera.position.lerpVectors(resume.p,camera.position,k);camera.quaternion.slerpQuaternions(resume.q,camera.quaternion,k);if(k>=1)resume=null;}
  camera.updateProjectionMatrix();
 }else orbit.update();
 // The original model is never edited. Only its sky shell/outer reconstruction is faded in the shader.
 const sf=exploring?1:smooth(.12,.39,p),ef=exploring?.65:smooth(.32,.85,p)*.94;
 if(Math.abs(skyFade.value-sf)>.0001||Math.abs(edgeFade.value-ef)>.0001){skyFade.value=sf;edgeFade.value=ef;world.updateVersion();}
 document.getElementById('landmarks').classList.toggle('visible',p>.91&&!exploring&&!clean);
 landmarks.forEach(el=>{
  projection.copy(locations[el.dataset.point]).project(camera);
  const x=(projection.x*.5+.5)*width,y=(-projection.y*.5+.5)*height;
  el.style.left=clamp(x,100,width-110)+'px';el.style.top=clamp(y-20,width<700?340:150,height-145)+'px';
  el.style.display=projection.z>1||Math.abs(projection.x)>.92?'none':'';
 });
 const eye=curve.getPoint(t);document.getElementById('map-eye').setAttribute('cx',77+eye.x*3);document.getElementById('map-eye').setAttribute('cy',65+eye.z*2);
}
function interfaceFrame(){
 const i=progress<.13?0:progress<.36?1:progress<.62?2:progress<.87?3:4;
 if(i!==active){active=i;chapters.forEach((el,n)=>{el.classList.toggle('active',n===i);el.setAttribute('aria-hidden',String(n!==i));el.inert=clean||exploring||n!==i});rail.forEach((el,n)=>{if(n===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});document.getElementById('stage-number').textContent=String(i).padStart(2,'0');document.querySelectorAll('header nav button').forEach((b,n)=>b.classList.toggle('nav-active',n===(i===4?1:0)));updateHint();}
 document.getElementById('progress-fill').style.transform='scaleX('+progress+')';
}
function frame(now){
 const dt=Math.min(.05,Math.max(0,(now-lastTime)/1000));lastTime=now;if(document.hidden)return;
 if(travel){const u=clamp((now-travel.start)/travel.duration),v=u*u*u*(u*(u*6-15)+10);scrollTo(0,lerp(travel.from,travel.to,v));read();if(u>=1)travel=null;}
 if(playing){const p=clamp(target+dt/65);scrollTo(0,p*maxScroll());read();if(p>=1)pause();}
 progress=reduce?target:damp(progress,target,7,dt);if(Math.abs(progress-target)<.000015)progress=target;
 interfaceFrame();if(ready){cameraFrame(progress,dt,now);renderer.render(scene,camera);}
}
function loadProgress(label,pct){document.getElementById('load-label').textContent=label;document.getElementById('load-fill').style.width=pct+'%';}
function fail(err){failed=true;document.getElementById('loading').classList.add('done');document.getElementById('fallback').hidden=false;console.error('World model:',err);}
async function boot(){
 try{
  loadProgress('正在读取完整模型',12);await new Promise(r=>setTimeout(r,30));
  renderer=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x03070e);
  scene.add(new THREE.HemisphereLight(0x9aaecb,0x302418,1.8));const key=new THREE.DirectionalLight(0xc7d6eb,2.2);key.position.set(2,6,3);scene.add(key);
  const detail=window.buildXianRefinement(THREE);detailGroup=detail.group;detailStats=detail.stats;const fine=window.buildXianFineDetail(THREE);detailGroup.add(fine.group);detailStats.triangles+=fine.triangles;detailStats.components+=fine.components;scene.add(detailGroup);
  camera=new THREE.PerspectiveCamera(49,width/height,.008,100);scene.add(camera);
  // Native 32-bit centers; disabling LoD avoids hidden point-budget reductions.
  spark=new SparkRenderer({renderer,enableLod:false,accumExtSplats:true,blurAmount:.15,minPixelRadius:0,maxStdDev:Math.sqrt(8),sortRadial:true,minSortIntervalMs:0});scene.add(spark);
  orbit=new OrbitControls(camera,renderer.domElement);orbit.enabled=false;orbit.enableDamping=true;orbit.dampingFactor=.07;orbit.minDistance=.12;orbit.maxDistance=32;orbit.maxPolarAngle=Math.PI*.485;orbit.enablePan=true;orbit.zoomSpeed=.5;orbit.rotateSpeed=.5;
  const str=atob(window.XIAN_SPZ_BASE64),bytes=new Uint8Array(str.length);for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  window.XIAN_SPZ_BASE64=null;loadProgress('正在解码全量高斯细节',40);
  world=new SplatMesh({fileBytes:bytes,fileName:'world.spz',lod:false,extSplats:true,objectModifier:skyModifier});world.rotation.x=-Math.PI/2;world.position.y=.43;scene.add(world);
  await world.initialized;
  if(world.numSplats!==866073)throw new Error('完整模型点数校验失败');
  loadProgress('全量模型已载入，正在准备镜头',85);ready=true;read();progress=target;resize();cameraFrame(progress,.016,performance.now());
  lastTime=performance.now();renderer.setAnimationLoop(frame);
  await new Promise(r=>setTimeout(r,600));loadProgress('长安夜景已就绪',100);document.getElementById('loading').classList.add('done');
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;renderer.setAnimationLoop(null);fail('图形上下文已中断，请刷新页面');});
 }catch(err){fail(err);read();interfaceFrame();}
 window.nightWalk={go,getState:()=>({ready,failed,progress,target,playing,refined,detailFocus,buildings:detailStats?.buildings,meshTriangles:detailStats?.triangles,detailComponents:detailStats?.components,quality:qualityLevels[qualityIndex],clean,exploring,points:world?.numSplats,precision:world?.extSplats?'32-bit centers':'unknown',lod:spark?.enableLod,activeSplats:spark?.activeSplats,camera:camera?.position.toArray(),renderSize:renderer?renderer.getDrawingBufferSize(new THREE.Vector2()).toArray():null}),setClean,setExplore,setRefined,viewDetail,inspect:()=>({camera,world,spark,orbit,detailGroup})};
}
document.addEventListener('visibilitychange',()=>{lastTime=performance.now();if(document.hidden)pause()});
requestAnimationFrame(()=>setTimeout(boot,30));
})();
