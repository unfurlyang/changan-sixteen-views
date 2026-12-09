import * as THREE from './vendor/three.module.js';
import {buildComputer} from './terminal-computer.js';
import {MemoryGaussians} from './terminal-gaussian.js';
import {makeTide} from './terminal-tide.js';
import {PaintingView} from './painting-view.js';

const $=id=>document.getElementById(id),clamp=THREE.MathUtils.clamp,mix=THREE.MathUtils.lerp;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const HOME={azimuth:.27,elevation:.15,zoom:1};
const CAMERA={azimuthRange:[-1.05,1.05],elevationRange:[-.12,.62],zoomRange:[.8,2.1],front:{azimuth:0,elevation:.04,zoom:1.08}};
const state={ready:false,p:0,playing:false,azimuth:HOME.azimuth,elevation:HOME.elevation,zoom:1,depth:.70,fps:0,error:null};
const stage=$('stage'),canvas=$('scene');
const works = [
 {id:'palace-concert', title:'宫乐图'},
 {id:'shudao', title:'明皇幸蜀 · 蜀道', description:'山路盘折，仪仗从青绿群峰间行过。'},
 {id:'qujiang', title:'曲江春游', description:'曲江池畔，春桃照水，丽人沿堤踏青。'},
 {id:'feixian', title:'飞天散花', description:'飞天逐云，飘带在青绿与赭色之间回旋。'},
 {id:'zanhua', title:'簪花游园', description:'花枝低映，仕女结伴走过唐宫春苑。'}
];
const query=new URL(location.href), choice=$('memory-select');
const work=works.find(item=>item.id===query.searchParams.get('art'))||works[0];
works.forEach(item=>choice.add(new Option(item.title,item.id)));
choice.value=work.id;
choice.addEventListener('change',()=>{
 query.searchParams.set('art',choice.value);
 location.assign(query.href);
});
const originalWork=work===works[0];
function describeWork(){
 if(originalWork)return;
 const title=document.querySelector('.painting-title');
 title.firstChild.textContent=work.title+' ';
 const label=document.querySelector('.work-label');
 label.querySelector('.eyebrow').textContent='唐画主题 · 生成配画';
 label.querySelector('h2').textContent=work.title;
 label.lastElementChild.textContent=work.description;
 const intro=document.querySelector('.intro p');
 intro.textContent='展卷、入舱，粒子渐聚。'+work.description;
 const about=$('information');
 about.querySelector('h2').textContent=work.title;
 const paras=about.querySelectorAll(':scope > p');
 paras[0].textContent=work.description;
 paras[1].textContent='这幅生成配画通过浅景深点云入舱，可拖动、缩放和全屏观看。';
 paras[2].textContent='正面至邻近角度保留完整构图，也可切回平面配画细看。';
 about.querySelector('.credits').replaceChildren();
 $('compare').textContent='查看配画';
 const comparison=$('original-dialog');
 comparison.querySelector('span').textContent=work.title+' · 生成配画';
 $('original-image').alt=work.title;
 document.querySelector('footer span').textContent=work.title+' · 唐画意象';
}
let renderer,camera,scene,inside,computer,memory,tide,innerRT,glass,card,config,modelBounds,painting;
let previous=0,clock=0,start=0,from=0,demoOffset=0,drag=null,targetDirty=false,targetTimer,frameSamples=[];
const resolution=new THREE.Vector2(),target=new THREE.Vector3();
const slot=new THREE.Vector3(),normal=new THREE.Vector3(),slotQuaternion=new THREE.Quaternion();
const cardInitial=new THREE.Vector3(),cardInitialQ=new THREE.Quaternion();

function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('visible'),2500);}
function autoTurn(p){return Math.sin(clamp((p-.44)/.56,0,1)*Math.PI)*.14;}
function pause(){if(state.playing)state.azimuth=clamp(state.azimuth+autoTurn(state.p)-demoOffset,...CAMERA.azimuthRange);state.playing=false;demoOffset=0;sync();}
function phase(){return state.p<.14?'展卷':state.p<.44?'入舱':state.p<1?'构筑':'入境';}
function sync(){
 if(!config)return;
 $('enter-painting').disabled=!state.ready||state.p<1;
 $('enter-painting').classList.toggle('available',state.ready&&state.p===1);
 $('stage-label').textContent={展卷:'原作 · 静待入画',入舱:'画卡 · 正在入舱',构筑:'粒子 · 画境渐成',入境:'记忆 · 已收藏'}[phase()];
 $('play').innerHTML=(state.playing?'暂停':state.p===1?'再入画':'入画')+' <span>↗</span>';
}
function play(restart=false){if(!state.ready)return;if(painting?.active)leavePainting();if(state.playing&&!restart){pause();return;}pause();if(restart||state.p>=1){state.p=0;Object.assign(state,HOME);}if(targetDirty){tide.setTarget(memory);targetDirty=false;}from=state.p;start=performance.now();demoOffset=autoTurn(from);state.playing=true;sync();}
function view(v){pause();if(painting?.active){painting.settle();painting.reset();return;}Object.assign(state,v);}
function fitMemory(){
 const bounds=memory.fullBounds,center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const scale=Math.min(3.02/size.x,2.47/size.y)*.97;
 memory.rotation.y=HOME.azimuth;
 memory.scale.set(scale,scale,2.85*state.depth/Math.max(size.z,.01));
 const extentX=size.x*scale*Math.cos(HOME.azimuth)+size.z*memory.scale.z*Math.sin(HOME.azimuth);
 const extentZ=size.x*scale*Math.sin(HOME.azimuth)+size.z*memory.scale.z*Math.cos(HOME.azimuth);
 memory.scale.multiplyScalar(Math.min(1,3.02/extentX,3.02/extentZ));
 memory.position.copy(center).multiply(memory.scale).applyQuaternion(memory.quaternion).negate().add(new THREE.Vector3(0,.84,-.97));
 memory.material.uniforms.clipMin.value.set(-1.54,-.48,-2.50);memory.material.uniforms.clipMax.value.set(1.54,2.20,.56);memory.material.uniforms.brightness.value=1.12;
 memory.updateMatrixWorld(true);memory.lastDirection=null;targetDirty=true;painting?.refresh();
}

function paintingBackground(image){
 const c=document.createElement('canvas');c.width=c.height=32;
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0,32,32);const pixels=ctx.getImageData(0,0,32,32).data;
 let r=0,g=0,b=0,n=0;for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(x<2||x>29||y<2||y>29){const i=(y*32+x)*4;r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];n++;}
 return new THREE.Color().setRGB(r/n/255,g/n/255,b/n/255,THREE.SRGBColorSpace);
}
function enterPainting(){
 if(!state.ready||state.p<1||painting.active)return;
 pause();painting.begin(camera);
 document.body.classList.add('in-painting');stage.classList.add('painting-mode');$('painting-tools').hidden=false;
 resize();$('leave-painting').focus({preventScroll:true});
 if(document.fullscreenElement===stage){painting.native=true;return;}
 try{const request=stage.requestFullscreen?.();if(request)request.then(()=>{if(painting.active)painting.native=true;else if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});}).catch(()=>{});}catch{}
}
function leavePainting(exitNative=true){
 if(!painting?.active)return;
 painting.stop();endDrag();document.body.classList.remove('in-painting');stage.classList.remove('painting-mode');$('painting-tools').hidden=true;
 if(exitNative&&document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
 resize();sync();$('enter-painting').focus({preventScroll:true});
}
function onFullscreenChange(){if(painting?.active&&painting.native&&document.fullscreenElement!==stage)leavePainting(false);resize();}

function setupEnvironment(){
 const studio=new THREE.Scene();studio.add(new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0xd6d1c6,side:THREE.BackSide})));
 for(const [x,y,z,w,h,r,g,b]of [[-5,4,4,5,7,5,4.7,4.2],[5,2,1,2,7,2.5,2.6,2.6],[0,7,-1,5,5,3,3,2.8]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b),side:THREE.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.lookAt(0,0,0);studio.add(m);}
 const reflection=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType});new THREE.CubeCamera(.1,30,reflection).update(renderer,studio);const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromCubemap(reflection.texture).texture;pmrem.dispose();scene.environment=environment;scene.environmentIntensity=.48;
 scene.add(new THREE.HemisphereLight(0xfff9e8,0x8c8270,1.1));
 const key=new THREE.DirectionalLight(0xfff7e6,2.2);key.position.set(-4,7,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=7;key.shadow.camera.bottom=-6;key.shadow.camera.near=.1;key.shadow.camera.far=30;key.shadow.bias=-.0003;key.shadow.normalBias=.02;scene.add(key);const fill=new THREE.DirectionalLight(0xe9f0ed,.65);fill.position.set(6,3,-3);scene.add(fill);
 return reflection.texture;
}
function makeGlass(reflection){return new THREE.ShaderMaterial({uniforms:{sharp:{value:innerRT.texture},studioReflection:{value:reflection},viewProjection:{value:new THREE.Matrix4()},resolution:{value:resolution}},vertexShader:`varying vec3 world,normalWorld,localPoint;void main(){localPoint=position;world=(modelMatrix*vec4(position,1.)).xyz;normalWorld=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,fragmentShader:`varying vec3 world,normalWorld,localPoint;uniform sampler2D sharp;uniform samplerCube studioReflection;uniform mat4 viewProjection;uniform vec2 resolution;void main(){vec3 V=normalize(cameraPosition-world),N=normalize(normalWorld);float cosI=clamp(dot(V,N),0.,1.);vec3 T=refract(-V,N,1./1.52);vec3 exitPoint=world+T*.024/max(abs(dot(T,N)),.12);vec4 q=viewProjection*vec4(exitPoint,1.);vec2 uv=q.xy/q.w*.5+.5;vec2 dispersion=(uv-gl_FragCoord.xy/resolution)*.012;vec3 transmitted=vec3(texture2D(sharp,uv+dispersion).r,texture2D(sharp,uv).g,texture2D(sharp,uv-dispersion).b);float fresnel=.04258+.95742*pow(1.-cosI,5.);vec3 reflected=textureCube(studioReflection,reflect(-V,N)).rgb;float border=max(abs(localPoint.x)/1.655,abs(localPoint.y)/1.4675);vec3 c=transmitted*(1.-fresnel)*(1.-.12*smoothstep(.88,1.,border))+reflected*fresnel;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});}
function makeGrain(){const size=128,data=new Uint8Array(size*size);let seed=77;for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=100+((seed>>>24)%58);}const texture=new THREE.DataTexture(data,size,size,THREE.RedFormat,THREE.UnsignedByteType);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;}
function plaque(){const c=document.createElement('canvas');c.width=1024;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#8e493c';ctx.font='48px "Gongyue Serif",serif';ctx.fillText('宫 乐 入 境',25,64);ctx.font='17px sans-serif';ctx.fillStyle='#716b5b';ctx.fillText('PALACE CONCERT / MEMORY 001',25,111);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(.93,.145),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));label.position.set(-.85,-1.005,.864);label.rotation.x=-.14;computer.group.add(label);}
function loadImage(url){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('素材加载失败：'+url));image.src=url;});}
function cropOriginal(image){const c=document.createElement('canvas'),crop=config.originalCrop||[0,0,image.width,image.height];c.width=crop[2];c.height=crop[3];c.getContext('2d').drawImage(image,...crop,0,0,c.width,c.height);$('original-image').src=c.toDataURL('image/jpeg',.96);return c;}
function cardTexture(image,digital){const c=document.createElement('canvas');c.width=1200;c.height=1000;const ctx=c.getContext('2d');ctx.fillStyle='#f5f0e5';ctx.fillRect(0,0,c.width,c.height);const scale=Math.min(1120/image.width,782/image.height);ctx.drawImage(image,40+(1120-image.width*scale)/2,35+(782-image.height*scale)/2,image.width*scale,image.height*scale);ctx.strokeStyle='#cfc5b5';ctx.beginPath();ctx.moveTo(40,853);ctx.lineTo(1160,853);ctx.stroke();ctx.fillStyle='#874637';ctx.font='34px "Gongyue Serif",serif';ctx.fillText(work.title,44,914);ctx.fillStyle='#8e8676';ctx.font='16px sans-serif';ctx.fillText(originalWork?(digital?'数字重绘 · 唐人画境':'唐人 · 佚名 · 原作'):'唐画主题 · 生成配画',44,956);ctx.textAlign='right';ctx.fillText('宫乐入境 / 00'+(works.indexOf(work)+1),1150,914);ctx.fillText('A MOMENT, KEPT.',1150,956);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function makeCard(original,master){const material=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,toneMapped:false,uniforms:{original:{value:cardTexture(original,false)},master:{value:cardTexture(master,true)},reveal:{value:0},swallow:{value:0},slot:{value:slot},normal:{value:normal}},vertexShader:`varying vec2 vUv;varying vec3 world;void main(){vUv=uv;world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,fragmentShader:`varying vec2 vUv;varying vec3 world;uniform sampler2D original,master;uniform float reveal,swallow;uniform vec3 slot,normal;void main(){if(swallow>.5&&dot(world-slot,normal)<0.)discard;float r=smoothstep(-.1,.1,reveal*1.2-vUv.x-.1);gl_FragColor=mix(texture2D(original,vUv),texture2D(master,vUv),r);
 #include <colorspace_fragment>
 }`});card=new THREE.Mesh(new THREE.PlaneGeometry(1.18,1),material);card.renderOrder=5;card.castShadow=true;scene.add(card);computer.driveSlot.getWorldPosition(slot);const q=new THREE.Quaternion();computer.driveSlot.getWorldQuaternion(q);normal.set(0,0,1).applyQuaternion(q);slotQuaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2));}
function updateCard(){const p=state.p;card.visible=p<.44;if(!card.visible)return;camera.updateMatrixWorld();cardInitial.set(0,0,-4).applyMatrix4(camera.matrixWorld);cardInitialQ.copy(camera.quaternion);const at=d=>slot.clone().addScaledVector(normal,d);const holdScale=1.08,slotScale=.74/1.18;card.material.uniforms.reveal.value=smooth((p-.045)/.12);card.material.uniforms.swallow.value=p>=.31?1:0;
 if(p<.14){card.position.copy(cardInitial);card.quaternion.copy(cardInitialQ);card.scale.setScalar(holdScale);}
 else if(p<.31){const t=smooth((p-.14)/.17);card.position.lerpVectors(cardInitial,at(1.38),t);card.quaternion.slerpQuaternions(cardInitialQ,slotQuaternion,t);card.scale.setScalar(mix(holdScale,slotScale,smooth(t*1.5)));}
 else{const t=smooth((p-.31)/.13);card.position.copy(at(mix(1.38,-.35,t)));card.quaternion.copy(slotQuaternion);card.scale.setScalar(slotScale);}
}
function setCamera(){if(painting?.active){painting.updateCamera(camera,performance.now());return;}const angle=clamp(state.azimuth+(state.playing?autoTurn(state.p)-demoOffset:0),...CAMERA.azimuthRange),elevation=state.elevation,back=new THREE.Vector3(Math.cos(elevation)*Math.sin(angle),Math.sin(elevation),Math.cos(elevation)*Math.cos(angle));const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),back).normalize(),up=new THREE.Vector3().crossVectors(back,right);modelBounds.getCenter(target);const tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),tanX=tanY*camera.aspect;let distance=0;for(const x of [modelBounds.min.x,modelBounds.max.x])for(const y of [modelBounds.min.y,modelBounds.max.y])for(const z of [modelBounds.min.z,modelBounds.max.z]){const v=new THREE.Vector3(x,y,z).sub(target);distance=Math.max(distance,v.dot(back)+Math.max(Math.abs(v.dot(right))/tanX,Math.abs(v.dot(up))/tanY)/.86);}camera.position.copy(target).addScaledVector(back,distance);camera.lookAt(target);camera.zoom=state.zoom;camera.updateProjectionMatrix();}
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio||1,1.5),2));renderer.setSize(w,h,false);renderer.getDrawingBufferSize(resolution);innerRT.setSize(resolution.x,resolution.y);painting?.resize(resolution.x,resolution.y);camera.aspect=w/h;setCamera();}
function render(now){requestAnimationFrame(render);if(!state.ready||document.hidden)return;const rawDt=previous?(now-previous)/1000:0,dt=Math.min(rawDt,.1);previous=now;clock+=dt;if(rawDt>0){frameSamples.push(rawDt);if(frameSamples.length>120)frameSamples.shift();state.fps=frameSamples.length/frameSamples.reduce((a,b)=>a+b,0);}if(state.playing){state.p=clamp(from+(now-start)/(config.terminal.duration*1000),0,1);if(state.p===1)pause();sync();}setCamera();updateCard();const build=clamp((state.p-.44)/.56,0,1);memory.visible=state.p>.44;memory.material.uniforms.reveal.value=build;tide.update(clock,state.p>.14&&state.p<.44?.7:0,1-smooth((build-.85)/.15),resolution.y,state.p>.44?build:-1);camera.updateMatrixWorld();glass.uniforms.viewProjection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);memory.update(camera,resolution);renderer.setRenderTarget(innerRT);renderer.clear();renderer.render(inside,camera);renderer.setRenderTarget(null);if(painting?.active)painting.render(scene,camera);else renderer.render(scene,camera);}

$('play').addEventListener('click',()=>play());$('replay').addEventListener('click',()=>play(true));$('front').addEventListener('click',()=>view(CAMERA.front));$('reset').addEventListener('click',()=>view(HOME));
$('depth').addEventListener('input',e=>{if(!state.ready)return;pause();state.depth=Number(e.target.value)/100;fitMemory();clearTimeout(targetTimer);targetTimer=setTimeout(()=>{tide.setTarget(memory);targetDirty=false;},160);});
$('about').addEventListener('click',()=>{$('information').hidden=false;pause();});$('close-about').addEventListener('click',()=>{$('information').hidden=true;});$('compare').addEventListener('click',()=>{pause();$('original-dialog').hidden=false;});$('close-original').addEventListener('click',()=>{$('original-dialog').hidden=true;});
$('enter-painting').addEventListener('click',enterPainting);$('leave-painting').addEventListener('click',()=>leavePainting());
$('painting-reset').addEventListener('click',()=>{painting.settle();painting.reset();});
$('painting-fit').addEventListener('click',()=>painting.fitWhole(camera));
$('painting-closer').addEventListener('click',()=>painting.zoomBy(-350));$('painting-farther').addEventListener('click',()=>painting.zoomBy(350));
$('fullscreen').addEventListener('click',async()=>{if(painting?.active){leavePainting();return;}if(state.ready&&state.p===1){enterPainting();return;}try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen();}catch{toast('可使用 F11 进入全屏');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('information').hidden=true;$('original-dialog').hidden=true;leavePainting();return;}if(e.target.matches('input,a')||!$('information').hidden||!$('original-dialog').hidden)return;if(painting?.active){if(e.key.toLowerCase()==='r'){e.preventDefault();painting.settle();painting.reset();}return;}if(e.target.matches('button'))return;if(e.code==='Space'){e.preventDefault();play();}if(e.key.toLowerCase()==='r')view(HOME);if(e.key.toLowerCase()==='f')$('fullscreen').click();});
canvas.addEventListener('pointerdown',e=>{if(!state.ready||e.button!==0||drag)return;pause();if(painting?.active)painting.settle();drag={id:e.pointerId,x:e.clientX,y:e.clientY,azimuth:state.azimuth,elevation:state.elevation,pan:e.shiftKey};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(painting?.active){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.pan)painting.pan(dx,dy);else painting.rotate(dx,dy);drag.x=e.clientX;drag.y=e.clientY;return;}state.azimuth=clamp(drag.azimuth-(e.clientX-drag.x)*.004,...CAMERA.azimuthRange);state.elevation=clamp(drag.elevation+(e.clientY-drag.y)*.003,...CAMERA.elevationRange);});
function endDrag(){const id=drag?.id;drag=null;canvas.classList.remove('dragging');if(id!==undefined&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}
canvas.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)endDrag();});canvas.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)endDrag();});canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)endDrag();});
canvas.addEventListener('wheel',e=>{if(!state.ready)return;e.preventDefault();pause();if(painting?.active)painting.zoomBy(e.deltaY);else state.zoom=clamp(state.zoom*Math.exp(-e.deltaY*.0006),...CAMERA.zoomRange);},{passive:false});
window.addEventListener('blur',endDrag);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();endDrag();}previous=0;});

async function init(){try{if(location.protocol==='file:')throw Error('请双击启动.cmd 打开本机展厅');config=await(await fetch('artwork.json')).json();
 if(!originalWork){
  config.id=work.id;config.title=work.title;config.original=config.master='assets/'+work.id+'-v01.webp';
  config.originalCrop=null;config.terminal.model='assets/'+work.id+'-v01.memorygs';config.terminal.depth=.38;
  config.terminal.source='生成配画浅景深点云';
  config.immersive.angleRange=.13;
 }
 describeWork();Object.assign(HOME,config.camera?.home);Object.assign(CAMERA,config.camera);Object.assign(state,HOME);if(!config.terminal)throw Error('记忆舱配置尚未准备完成');renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;scene=new THREE.Scene();scene.background=new THREE.Color(0xe9e5dc);inside=new THREE.Scene();inside.background=new THREE.Color(0x242820);camera=new THREE.PerspectiveCamera(29,1,.1,100);innerRT=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});glass=makeGlass(setupEnvironment());computer=buildComputer(glass,makeGrain());scene.add(computer.group);plaque();modelBounds=new THREE.Box3().setFromObject(computer.group);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.ShadowMaterial({color:0x665b46,opacity:.10}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.81;floor.receiveShadow=true;scene.add(floor);resize();$('loading-text').textContent='正在展卷与读取画境';await document.fonts.load('34px "Gongyue Serif"');const [original,master,response]=await Promise.all([loadImage(config.original),loadImage(config.master),fetch(config.terminal.model)]);if(!response.ok)throw Error('三维画境文件加载失败');memory=new MemoryGaussians(await response.arrayBuffer());inside.add(memory);state.depth=config.terminal.depth;$('depth').value=state.depth*100;fitMemory();tide=makeTide(false);inside.add(tide.mesh);tide.setTarget(memory);targetDirty=false;makeCard(cropOriginal(original),master);painting=new PaintingView(renderer,inside,memory,innerRT.texture,paintingBackground(master),{...config.immersive,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:config.immersive?.duration});new ResizeObserver(resize).observe(stage);document.addEventListener('fullscreenchange',onFullscreenChange);state.ready=true;for(const id of ['play','replay','front','reset'])$(id).disabled=false;$('loading').classList.add('done');sync();window.__gongyue={getState:()=>({...state,phase:phase(),gaussianCount:memory.count,renderType:originalWork?'3D Gaussian splatting':'浅景深高斯点云',immersive:painting.diagnostics(),renderMode:painting.active?'full-screen-gaussians':'glass-terminal'}),getConfig:()=>structuredClone(config)};requestAnimationFrame(render);
 }catch(error){state.error=String(error.message||error);console.error(error);$('loading-text').textContent=state.error;window.__gongyue={getState:()=>({...state})};}}
init();
