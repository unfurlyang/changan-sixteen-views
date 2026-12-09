import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { config as initialConfig, pageConfigs } from './showcase-config.js';

const root = document.querySelector('#showcase');
const canvas = document.querySelector('#stage');
const loading = document.querySelector('#loading');
const loadDetail = document.querySelector('#loadDetail');
const errorBox = document.querySelector('#error');
const progressFill = document.querySelector('#progressFill');
const restart = document.querySelector('#restart');
let config = initialConfig;
let pageKey = config.page || 'seal';
const pageOrder = Object.keys(pageConfigs);
const isBronze = () => pageKey === 'bronze';
const isPearl = () => pageKey === 'pearl';
const isFinale = () => pageKey === 'finale';
if (isBronze()) root.classList.add('bronze-page');
if (isPearl()) root.classList.add('pearl-page');
if (isFinale()) root.classList.add('finale-page');
document.title = `${config.titleZh} · 点云展陈`;
root.setAttribute('aria-label', `${config.titleZh}点云展陈`);
canvas.setAttribute('aria-label', `${config.titleZh}三维点云`);
const pageIndex = pageOrder.indexOf(pageKey) + 1;
document.querySelector('.index').textContent = `${String(pageIndex).padStart(2, '0')} / 04`;
const pageHint = document.createElement('span');
pageHint.className = 'page-hint';
pageHint.textContent = isFinale() ? '终章 · 向上回看' : '滚动探索 · 自动展陈';
root.appendChild(pageHint);
let wheelAmount = 0;
let wheelLast = 0;
let navigating = false;
let autoNavigated = false;
const nextPage = () => pageOrder[(pageOrder.indexOf(pageKey) + 1) % pageOrder.length];
function goToPage(name) {
  if (!name || name === pageKey || navigating) return false;
  navigating = true;
  loadModel(name).then(next => {
    changePage(name, next);
  }).catch(err => {
    console.warn('[showcase] cannot switch model:', name, err);
  }).finally(() => { navigating = false; });
  return true;
}
function changePage(name, cached) {
  const currentAttr = particleGeometry && particleGeometry.getAttribute('aTarget');
  const oldTarget = currentAttr ? currentAttr.array.slice() : null;
  config = pageConfigs[name]; pageKey = name; autoNavigated = false;
  root.classList.toggle('bronze-page', isBronze()); root.classList.toggle('pearl-page', isPearl());
  root.classList.toggle('finale-page', isFinale());
  setCopy();
  pageHint.textContent = isFinale() ? '终章 · 向上回看' : '滚动探索 · 自动展陈';
  document.title = `${config.titleZh} · 点云展陈`;
  restart.setAttribute('aria-label', `重启${config.titleZh}点云展陈`);
  document.querySelector('.index').textContent = `${String(pageOrder.indexOf(pageKey) + 1).padStart(2, '0')} / 04`;
  modelInfo = cached;
  buildParticles(cached, oldTarget);
  resize();
  root.classList.remove('ready'); void root.offsetWidth; root.classList.add('ready');
  resetCycle();
}
addEventListener('wheel', event => {
  // 章内预览不切换重器；只有展开全屏后才接管滚轮。
  if (window.frameElement && window.frameElement.hasAttribute('inert')) return;
  if (event.ctrlKey || navigating || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
  event.preventDefault();
  const now = performance.now();
  if (now - wheelLast > 250 || Math.sign(wheelAmount) !== Math.sign(event.deltaY)) wheelAmount = 0;
  wheelLast = now;
  wheelAmount += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  if (Math.abs(wheelAmount) < 90) return;
  const currentIndex = pageOrder.indexOf(pageKey);
  const targetPage = pageOrder[(currentIndex + (wheelAmount > 0 ? 1 : -1) + pageOrder.length) % pageOrder.length];
  if (targetPage) {
    goToPage(targetPage);
  }
}, { passive: false });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, .01, 100);
camera.position.set(0, 0, 7.2);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x101917, 0);
let particleSystem, particleMaterial, particleGeometry, elapsed = 0, cycleStart = performance.now(), modelInfo;
const pageCache = new Map();
const loader = new GLTFLoader();
const draco = new DRACOLoader();
draco.setDecoderPath('./vendor/draco/');
loader.setDRACOLoader(draco);
let visible = !window.frameElement;
let frame = 0, previousFrame = 0, pausedAt = 0;
let currentBodyCount = -1;
const bodyContent = document.querySelector('#bodyContent');

function syncRendering() {
  const shouldRender = visible && !document.hidden && !!particleMaterial;
  if (shouldRender && !frame) {
    if (pausedAt) cycleStart += performance.now() - pausedAt;
    pausedAt = 0;
    previousFrame = 0;
    frame = requestAnimationFrame(render);
  } else if (!shouldRender && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
    pausedAt = performance.now();
  }
}
if (window.frameElement) {
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'tech-showcase-visibility') return;
    visible = !!event.data.visible;
    syncRendering();
  });
}
document.addEventListener('visibilitychange', syncRendering);

function setCopy() {
  root.setAttribute('aria-label', `${config.titleZh}点云展陈`);
  canvas.setAttribute('aria-label', `${config.titleZh}三维点云`);
  document.querySelector('.eyebrow-text').textContent = config.categoryEn;
  document.querySelector('.title-text').textContent = config.titleZh;
  document.querySelector('.alias-text').textContent = config.aliasEn;
  const intro = document.querySelector('.intro-text');
  intro.textContent = config.introZh;
  intro.style.display = config.introZh ? '' : 'none';
  document.querySelector('#motto').textContent = config.mottoZh;
  const swatches = document.querySelector('#swatches');
  swatches.replaceChildren();
  config.palette.forEach(p => { const el = document.createElement('span'); el.className='swatch'; el.title=p.name; el.style.backgroundColor=p.value; swatches.appendChild(el); });
  const tags = document.querySelector('#craftTags');
  tags.replaceChildren();
  config.craftTags.forEach(t => { const el = document.createElement('span'); el.className='tag'; el.textContent=t; tags.appendChild(el); });
  const feats = document.querySelector('#features');
  feats.replaceChildren();
  config.features.forEach(t => { const el = document.createElement('span'); el.className='feature'; el.textContent=t; feats.appendChild(el); });
}
setCopy();

function showError(message) { loading.hidden = true; errorBox.hidden = false; errorBox.textContent = message; console.error(message); }
function setLoad(v) { loadDetail.textContent = `${Math.round(v * 100)}%`; }

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, window.frameElement?.hasAttribute('inert') ? 1.15 : 1.65));
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const safeScale = Math.min(w / config.referenceViewport.width, h / config.referenceViewport.height);
  root.style.setProperty('--layout-scale', safeScale.toFixed(4));
  if (particleMaterial) {
    const projected = Math.min(h, 900); const viewportScale = projected / config.referenceViewport.height;
    particleMaterial.uniforms.uViewportScale.value = viewportScale;
    particleMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    console.debug('[showcase] resize', { canvas:[w,h], particleViewportScale:viewportScale, referencePointSize:config.referencePointSize, cssPointSize:config.referencePointSize*viewportScale, physicalPointSize:config.referencePointSize*viewportScale*renderer.getPixelRatio(), pixelRatio:renderer.getPixelRatio(), layoutScale:safeScale });
  }
}
addEventListener('resize', resize);

function sampleColor(mesh, uv, target) {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (mat?.color) target.copy(mat.color);
  else target.setRGB(.35,.47,.42);
  // Keep the point cloud white with only a restrained luminance variation.
  const luminance = Math.max(.35, Math.min(1, target.r * .22 + target.g * .7 + target.b * .08));
  target.setRGB(.84 + luminance * .12, .84 + luminance * .12, .84 + luminance * .12);
  if (isBronze()) target.setRGB(.38 + luminance * .18, .55 + luminance * .23, .39 + luminance * .2);
  if (isPearl()) target.setRGB(.30 + luminance * .18, .52 + luminance * .25, .82 + luminance * .16);
  if (isFinale()) target.setRGB(.90, .56, .22);
  const tex = mat?.map;
  if (!tex?.image || !mesh.geometry.attributes.uv) return target;
  // Texture sampling is optional; material fallback keeps sampling reliable for non-readable images.
  return target;
}

function collectTriangles(rootNode) {
  const tris=[]; const box=new THREE.Box3(); const tmpBox=new THREE.Box3();
  rootNode.updateMatrixWorld(true);
  rootNode.traverse(obj => { if (!obj.isMesh || !obj.geometry?.attributes?.position) return; const geo=obj.geometry; const pos=geo.attributes.position; const idx=geo.index; const mat=obj.material; const m4=obj.matrixWorld; const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
    for (let i=0; i<(idx ? idx.count : pos.count); i+=3) { const ia=idx?idx.getX(i):i, ib=idx?idx.getX(i+1):i+1, ic=idx?idx.getX(i+2):i+2; a.fromBufferAttribute(pos,ia).applyMatrix4(m4); b.fromBufferAttribute(pos,ib).applyMatrix4(m4); c.fromBufferAttribute(pos,ic).applyMatrix4(m4); const area=ab.subVectors(b,a).cross(ac.subVectors(c,a)).length()*.5; if (area>1e-10) { tris.push({a:a.clone(),b:b.clone(),c:c.clone(),area,mesh:obj,material:mat}); tmpBox.setFromPoints([a,b,c]); box.union(tmpBox); } }
  });
  if (!tris.length) throw new Error('GLB 中没有可采样的有效三角形');
  const size=box.getSize(new THREE.Vector3()); const center=box.getCenter(new THREE.Vector3()); const maxDim=Math.max(size.x,size.y,size.z); const scale=2.35/maxDim;
  tris.forEach(t => { t.a.sub(center).multiplyScalar(scale); t.b.sub(center).multiplyScalar(scale); t.c.sub(center).multiplyScalar(scale); });
  return { tris, box, center, scale };
}

function buildParticles(info, previousTarget = null) {
  const { tris } = info; const totalArea=tris.reduce((s,t)=>s+t.area,0); const cumulative=new Float64Array(tris.length); let run=0; tris.forEach((t,i)=>{run+=t.area; cumulative[i]=run;});
  const count=config.particleCount; const positions=new Float32Array(count*3), starts=new Float32Array(count*3), scatters=new Float32Array(count*3), colors=new Float32Array(count*3), delays=new Float32Array(count), edges=new Float32Array(count), seeds=new Float32Array(count);
  const rng=mulberry32(33721); const pick=()=>{ const r=rng()*totalArea; let lo=0,hi=cumulative.length-1; while(lo<hi){const mid=(lo+hi)>>1;if(cumulative[mid]<r)lo=mid+1;else hi=mid;} return tris[lo]; };
  const p=new THREE.Vector3(), n=new THREE.Vector3(), ab=new THREE.Vector3(), ac=new THREE.Vector3(), col=new THREE.Color();
  for(let i=0;i<count;i++) { const t=pick(); let u=rng(), v=rng(); if(u+v>1){u=1-u;v=1-v;} ab.subVectors(t.b,t.a); ac.subVectors(t.c,t.a); p.copy(t.a).addScaledVector(ab,u).addScaledVector(ac,v); n.copy(ab).cross(ac).normalize(); const j=i*3; positions[j]=p.x;positions[j+1]=p.y;positions[j+2]=p.z; if(previousTarget && previousTarget.length === positions.length){ starts[j]=previousTarget[j]; starts[j+1]=previousTarget[j+1]; starts[j+2]=previousTarget[j+2]; } else { const spread=.72+rng()*.62; starts[j]=p.x*(.3+rng()*.2)+(.2+rng()*.9); starts[j+1]=-.95+rng()*.22; starts[j+2]=p.z*(.3+rng()*.2)+(rng()-.5)*.8; } const spread=.72+rng()*.62; scatters[j]=p.x+n.x*spread+(rng()-.5)*.5; scatters[j+1]=p.y+n.y*spread+(rng()-.5)*.5; scatters[j+2]=p.z+n.z*spread+(rng()-.5)*.5; sampleColor(t.mesh,null,col); if(isFinale()){ const palette=rng(); if(palette<.52) col.setRGB(.93,.62,.25); else if(palette<.9) col.setRGB(.78,.12,.08); else col.setRGB(.32,.38,.46); } const brightness=.86+rng()*.22; colors[j]=Math.min(1,col.r*brightness);colors[j+1]=Math.min(1,col.g*brightness);colors[j+2]=Math.min(1,col.b*brightness); delays[i]=rng()*.62; edges[i]=.9+rng()*.25; seeds[i]=rng(); }
  particleGeometry=new THREE.BufferGeometry();
  const attr=(name,array,size)=>particleGeometry.setAttribute(name,new THREE.BufferAttribute(array,size));
  // Keep a conventional position attribute for Three.js frustum culling and diagnostics;
  // the shader still animates from the custom attributes on the GPU.
  attr('position',positions,3); attr('aTarget',positions,3);attr('aStart',starts,3);attr('aScatter',scatters,3);attr('aColor',colors,3);attr('aDelay',delays,1);attr('aEdge',edges,1);attr('aSeed',seeds,1);
  particleMaterial=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending, uniforms:{uTime:{value:0},uViewportScale:{value:1},uPixelRatio:{value:renderer.getPixelRatio()},uPointSize:{value:config.referencePointSize}}, vertexShader:`attribute vec3 aTarget,aStart,aScatter,aColor; attribute float aDelay,aEdge,aSeed; varying vec3 vColor; varying float vAlpha; uniform float uTime,uViewportScale,uPixelRatio,uPointSize; void main(){ float t=mod(uTime,10.0); float appear=smoothstep(0.05+aDelay,2.95,aDelay+t); float dissolve=smoothstep(7.25+aDelay,9.7,t); float breathe=sin(uTime*2.2+aSeed*6.2831)*0.008; vec3 pos=mix(aStart,aTarget,appear); pos+=normalize(aTarget)*breathe; pos=mix(pos,aScatter,dissolve); vec4 mv=modelViewMatrix*vec4(pos,1.0); float depthScale=3.2/max(1.0,-mv.z); gl_PointSize=uPointSize*uViewportScale*uPixelRatio*depthScale*aEdge; gl_Position=projectionMatrix*mv; vColor=aColor; vAlpha=(1.0-dissolve)*smoothstep(0.0,0.12,appear); }`, fragmentShader:`varying vec3 vColor; varying float vAlpha; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p); float soft=1.0-smoothstep(.28,.5,d); if(soft<.01) discard; gl_FragColor=vec4(vColor*1.35,soft*vAlpha*.94); }`});
  particleMaterial.onBeforeCompile = (shader) => { console.debug('[showcase] particle shader compiled'); };
  if (particleSystem) { particleSystem.geometry.dispose(); particleSystem.material.dispose(); scene.remove(particleSystem); }
  particleSystem=new THREE.Points(particleGeometry,particleMaterial); scene.add(particleSystem); window.__showcase = { config, scene, camera, renderer, particleSystem, particleMaterial, particleGeometry, modelInfo }; const xs=[]; for(let q=0;q<positions.length;q+=3){xs.push(positions[q],positions[q+1],positions[q+2]);} console.info('[showcase] particle count', particleGeometry.getAttribute('position').count, 'range', JSON.stringify({min:Math.min(...xs.slice(0,3000)), max:Math.max(...xs.slice(0,3000)), first:Array.from(positions.slice(0,3)), color:Array.from(colors.slice(0,3))})); return particleSystem;
}
function mulberry32(a){return function(){let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}

function typeBody(t) {
  const body = config.bodyZh;
  const chars = Math.min(body.length, Math.max(0, Math.floor((t - 1.55) * 26)));
  if (chars === currentBodyCount) return;
  currentBodyCount = chars;
  bodyContent.textContent = body.slice(0, chars);
}
function resetCycle() {
  cycleStart = performance.now();
  if (pausedAt) pausedAt = cycleStart;
  currentBodyCount = -1;
  root.classList.remove('ready');
  void root.offsetWidth;
  root.classList.add('ready');
}
function cycle(now) {
  const t = Math.max(0, (now - cycleStart) / 1000);
  elapsed = Math.min(t, config.duration);
  particleMaterial.uniforms.uTime.value = elapsed;
  progressFill.style.transform = `scaleX(${elapsed / config.duration})`;
  typeBody(elapsed);
  if (!autoNavigated && t >= config.duration) autoNavigated = goToPage(nextPage());
}
restart.setAttribute('aria-label', `重启${config.titleZh}点云展陈`);
restart.addEventListener('click', resetCycle);

function loadModel(key, showProgress = false) {
  if (pageCache.has(key)) return pageCache.get(key);
  const pending = new Promise((resolve, reject) => {
    const progress = showProgress ? (p => setLoad(p.total ? p.loaded / p.total : 0)) : undefined;
    loader.load(pageConfigs[key].modelPath, gltf => {
      try { resolve(collectTriangles(gltf.scene)); }
      catch (error) { reject(error); }
    }, progress, reject);
  }).catch(error => {
    pageCache.delete(key);
    throw error;
  });
  pageCache.set(key, pending);
  return pending;
}
async function load() {
  try {
    modelInfo = await loadModel(pageKey, true);
    buildParticles(modelInfo);
    resize();
    loading.hidden = true;
    resetCycle();
    syncRendering();
  } catch (err) { showError(`器物点云载入失败：${err?.message || err}`); }
}
function render(now) {
  frame = requestAnimationFrame(render);
  const interval = window.frameElement?.hasAttribute('inert') ? 1000 / 30 : 1000 / 60;
  if (previousFrame && now - previousFrame < interval - 2) return;
  previousFrame = now;
  cycle(now);
  const t = elapsed;
  particleSystem.rotation.y = config.modelRotation.y + (reduceMotion ? 0 : t * .025);
  particleSystem.position.x = isBronze() ? -1.05 : isFinale() ? 0 : .48;
  particleSystem.position.y = Math.sin(t * 1.25) * .012;
  renderer.render(scene,camera);
}
load();

/* [TECH-SHOWCASE] 宿主桥：主页切换按钮经 iframe.contentWindow.__SX 调用 */
window.__SX = {
  next: function () { goToPage(nextPage()); },
  prev: function () { goToPage(pageOrder[(pageOrder.indexOf(pageKey) + pageOrder.length - 1) % pageOrder.length]); },
  go: function (n) { goToPage(n); },
  restart: resetCycle,
  current: function () { return config.titleZh; }
};

// Escape inside the embedded exhibition closes the parent top-layer dialog.
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && window.parent !== window) {
    event.preventDefault();
    window.parent.postMessage({type:'tech-showcase-close'}, window.location.origin);
  }
});
