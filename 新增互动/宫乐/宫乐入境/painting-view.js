import * as THREE from './vendor/three.module.js';

const clamp=THREE.MathUtils.clamp;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

/** A separate close view of the actual Gaussian scene, with a linear-light dissolve. */
export class PaintingView {
 constructor(renderer,inside,memory,interiorTexture,background,settings={}){
  this.renderer=renderer;this.inside=inside;this.memory=memory;
  this.duration=settings.duration??1400;
  this.zoomRange=settings.zoomRange??[.4,3.4];
  this.angleRange=settings.angleRange??.175;this.elevationRange=settings.elevationRange??.0875;
  this.active=false;this.blend=0;this.native=false;
  this.baseBackground=inside.background.clone();this.background=background;
  this.from={position:new THREE.Vector3(),quaternion:new THREE.Quaternion(),zoom:1};
  this.poseCamera=new THREE.PerspectiveCamera();
  this.view={azimuth:memory.rotation.y,elevation:0,zoom:1,panX:0,panY:0};
  this.exterior=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  this.output=new THREE.Scene();this.outputCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  this.material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{interior:{value:interiorTexture},exterior:{value:this.exterior.texture},amount:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 vUv;uniform sampler2D interior,exterior;uniform float amount;void main(){gl_FragColor=vec4(mix(texture2D(exterior,vUv).rgb,texture2D(interior,vUv).rgb,amount),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
  this.output.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material));
  this.refresh();
 }
 refresh(){
  this.memory.updateMatrixWorld(true);
  this.center=this.memory.fullBounds.getCenter(new THREE.Vector3()).applyMatrix4(this.memory.matrixWorld);
  const data=this.memory.texture.image.data,points=[],p=new THREE.Vector3();
  const low=this.memory.material.uniforms.clipMin.value,high=this.memory.material.uniforms.clipMax.value;
  for(let i=0;i<this.memory.count;i+=Math.max(1,Math.ceil(this.memory.count/4096))){
   const k=i*16;if(data[k+3]<.15)continue;
   p.fromArray(data,k).applyMatrix4(this.memory.matrixWorld);
   if(p.x<low.x||p.x>high.x||p.y<low.y||p.y>high.y||p.z<low.z||p.z>high.z)continue;
   points.push(p.clone().sub(this.center));
  }
  this.points=points;this.key='';
 }
 begin(camera){
  this.active=true;this.blend=0;this.started=performance.now();
  this.from.position.copy(camera.position);this.from.quaternion.copy(camera.quaternion);this.from.zoom=camera.zoom;
  this.reset();
 }
 stop(){this.active=false;this.blend=0;this.native=false;this.inside.background.copy(this.baseBackground);}
 reset(){Object.assign(this.view,{azimuth:this.memory.rotation.y,elevation:0,zoom:1,panX:0,panY:0});}
 settle(){this.blend=1;this.started=performance.now()-this.duration;}
 rotate(dx,dy){this.settle();this.view.azimuth=clamp(this.view.azimuth-dx*.0025,this.memory.rotation.y-this.angleRange,this.memory.rotation.y+this.angleRange);this.view.elevation=clamp(this.view.elevation+dy*.0018,-this.elevationRange,this.elevationRange);}
 pan(dx,dy){this.settle();this.view.panX=clamp(this.view.panX-dx*.002/this.view.zoom,-1.8,1.8);this.view.panY=clamp(this.view.panY+dy*.002/this.view.zoom,-1.3,1.3);}
 zoomBy(amount){this.settle();this.view.zoom=clamp(this.view.zoom*Math.exp(-amount*.00065),...this.zoomRange);}
 framing(camera){
  const {azimuth:a,elevation:e}=this.view,key=[a,e,camera.aspect,camera.fov].join('/');
  if(key===this.key)return this.frame;
  const back=new THREE.Vector3(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),back).normalize(),up=new THREE.Vector3().crossVectors(back,right);
  const projected=this.points.map(p=>[p.dot(right),p.dot(up),p.dot(back)]);
  const tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),tanX=tanY*camera.aspect;
  const near=Math.max(...projected.map(p=>p[2]));
  const coverage=d=>{let x=0,y=0;for(const p of projected){const depth=Math.max(.05,d-p[2]);x=Math.max(x,Math.abs(p[0])/(depth*tanX));y=Math.max(y,Math.abs(p[1])/(depth*tanY));}return {x,y};};
  let low=near+.15,high=near+40;
  // Cover the viewport in both axes; zooming back or “看全画” gives complete framing.
  for(let i=0;i<16;i++){const d=(low+high)/2,c=coverage(d);if(Math.min(c.x,c.y)>1.035)low=d;else high=d;}
  const distance=(low+high)/2;
  this.key=key;this.frame={back,right,up,distance,coverage:coverage(distance)};return this.frame;
 }
 fitWhole(camera){this.settle();this.reset();const {coverage}=this.framing(camera);this.view.zoom=clamp(.95/Math.max(coverage.x,coverage.y),...this.zoomRange);}
 updateCamera(camera,now){
  this.blend=this.duration===0?1:smooth((now-this.started)/this.duration);
  const f=this.framing(camera),point=this.center.clone().addScaledVector(f.right,this.view.panX).addScaledVector(f.up,this.view.panY);
  this.poseCamera.position.copy(point).addScaledVector(f.back,f.distance);this.poseCamera.lookAt(point);
  camera.position.lerpVectors(this.from.position,this.poseCamera.position,this.blend);
  camera.quaternion.slerpQuaternions(this.from.quaternion,this.poseCamera.quaternion,this.blend);
  camera.zoom=THREE.MathUtils.lerp(this.from.zoom,this.view.zoom,this.blend);camera.updateProjectionMatrix();
  this.inside.background.lerpColors(this.baseBackground,this.background,this.blend);
 }
 resize(w,h){this.exterior.setSize(w,h);this.key='';}
 render(scene,camera){
  const amount=smooth((this.blend-.12)/.82);
  if(amount<1){this.renderer.setRenderTarget(this.exterior);this.renderer.clear();this.renderer.render(scene,camera);}
  this.material.uniforms.amount.value=amount;
  this.renderer.setRenderTarget(null);this.renderer.render(this.output,this.outputCamera);
 }
 diagnostics(){return {active:this.active,blend:this.blend,view:{...this.view},sampleCount:this.points.length,coverage:this.frame?{x:this.frame.coverage.x*this.view.zoom,y:this.frame.coverage.y*this.view.zoom}:null};}
}
