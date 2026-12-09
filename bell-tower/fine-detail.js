/* Authored close-range detailing. All source splats remain in the original asset. */
window.XIAN_REFINEMENT_REGIONS.push([-.49,1.025,.125,.275,-.49,-.24],[-.49,3.25,.125,1.2,-.49,-.24]);
// Rebuild the near podium, where the original scan was still bleeding through the tower.
window.XIAN_REFINEMENT_REGIONS.push([-1.36,2.6,.64,.51,-.4,.12],[-1.12,1.62,.23,.46,-.4,.12]);
for(let i=0;i<5;i++)window.XIAN_REFINEMENT_REGIONS[i][4]=-.4;
window.buildXianFineDetail=function(THREE){
 const group=new THREE.Group(),batches=new Map();let triangles=0,components=0;
 const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,20,4),leaf=new THREE.IcosahedronGeometry(1,2);
 const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion();
 const mat=(color,emissive=0,roughness=.5,metalness=.3)=>new THREE.MeshStandardMaterial({color,emissive,roughness,metalness});
 const steel=mat(0x5c6771,0x111721,.34,.75),concrete=mat(0x4e4c45,0x100e0a,.82,.1),black=mat(0x111c27,0x050c15,.2,.6),bronze=mat(0x8d795b,0x241806,.4,.6);
 const warm=mat(0xad9a72,0xd5a664,.35,.25),cool=mat(0x9db4c9,0x789bbd,.3,.4),red=mat(0x812321,0xb63524,.35,.2),green=mat(0x263e2e,0x040906,.9,.1);
 const nearGlass=mat(0x294658,0x0a1c2a,.19,.55);
 // Small, deterministic material relief for close inspection, independent of screen size.
 function surfaceTexture(base,grain){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const c=canvas.getContext('2d');c.fillStyle=base;c.fillRect(0,0,1024,1024);
  let seed=7139;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<38000;i++){c.fillStyle=rand()>.5?'rgba(240,222,180,.09)':'rgba(8,13,17,.1)';c.fillRect(rand()*1024,rand()*1024,1+rand()*3,grain?1+rand()*22:1+rand()*3);}
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
 }
 concrete.map=surfaceTexture('#79756c',false);bronze.map=surfaceTexture('#b8a47e',true);
 function add(geo,material,p,s,r=[0,0,0]){const k=geo.uuid+material.uuid;if(!batches.has(k))batches.set(k,{geo,material,rows:[]});quat.setFromEuler(new THREE.Euler(...r));matrix.compose(new THREE.Vector3(...p),quat,new THREE.Vector3(...s));batches.get(k).rows.push(matrix.clone());}
 const b=(m,x,y,z,w,h,d,ry=0)=>add(box,m,[x,y,z],[w,h,d],[0,ry,0]);
 const hash=n=>{const t=Math.sin(n*127.17)*43758.5453;return t-Math.floor(t)};
 const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=256;const ctx=signCanvas.getContext('2d');ctx.fillStyle='#14252a';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#b8a374';ctx.lineWidth=8;ctx.strokeRect(12,12,1000,232);ctx.font='70px "Microsoft YaHei"';ctx.textAlign='center';ctx.fillStyle='#efcf8b';ctx.fillText('长 安 夜 色',512,110);ctx.font='27px sans-serif';ctx.fillStyle='#9eaeb1';ctx.fillText('XI’AN  ·  AFTER DARK',512,177);
 const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;const signMat=new THREE.MeshStandardMaterial({map:signTexture,emissiveMap:signTexture,emissive:0xffffff,emissiveIntensity:.7,roughness:.65});
 signTexture.anisotropy=8;
 // Crisp podium glazing, recessed joints, entrance mullions and overhead shop fascia.
 for(const [px,pz,pw,pd,ph] of [[-1.36,-2.6,1.23,.98,.28],[-1.12,-1.62,.4,.86,.34]]){
 b(concrete,px,.04+ph/2,pz,pw,ph,pd);
 for(let side=0;side<4;side++){
  const width=side%2?pd:pw,n=side%2?22:28;
  for(let floor=0;floor<Math.round(ph/.077);floor++)for(let j=0;j<n;j++){
   const u=(j+.5)*width/n-width/2,yy=.102+floor*.077;
   if(side%2===0){const zz=pz+(side===0?1:-1)*pd*.502;b(nearGlass,px+u,yy,zz,width/n*.88,.063,.004);b(steel,px+u-width/n*.47,yy,zz,.0015,.075,.008);b(steel,px+u,yy-.036,zz,width/n,.002,.008);}
   else{const xx=px+(side===1?1:-1)*pw*.502;b(nearGlass,xx,yy,pz+u,.004,.063,width/n*.88);b(steel,xx,yy,pz+u-width/n*.47,.008,.075,.0015);b(steel,xx,yy-.036,pz+u,.008,.002,width/n);}
  }
 }
 for(let j=0;j<8;j++){
  const x=px+(j+.5)*pw/8-pw/2;
  b(signMat,x,.015+ph,pz+pd*.51,pw/8*.88,.031,.003);
  b(steel,x,.042+ph,pz+pd*.55,pw/8,.005,.085);
 }
 for(let j=0;j<6;j++)b(concrete,px,.031+j*.003,pz+pd*.55+(5-j)*.008,.23,.004,.013);
 for(let j=0;j<9;j++){
  const zz=pz+(j/8-.5)*pd*.72;
  b(steel,px,.065+ph,zz,pw*.25,.043,.045);
  for(let k=0;k<8;k++)b(black,px+(k/7-.5)*pw*.22,.089+ph,zz,.001,.001,.042);
 }
 for(let floor=0;floor<Math.round(ph/.077);floor++)b(bronze,px+pw*.505,.065+floor*.077,pz,.004,.002,pd);
 }
 for(const a of window.XIAN_DISTRICT_BUILDINGS){
  const z=-a.y,top=.12+a.h,seed=a.index*19;
  // Roof plant gains fan rings, shafts, walkways and screened mechanical floors.
  for(let i=0;i<3;i++){
   const x=a.x+(i-1)*a.w*.21;
   add(cylinder,steel,[x,top+.06,z],[.024,.009,.024]);
   for(let j=0;j<12;j++){const angle=j*Math.PI/6;b(black,x+Math.sin(angle)*.013,top+.066,z+Math.cos(angle)*.013,.009,.002,.002,-angle);}
  }
  for(let j=0;j<32;j++)b(steel,a.x-a.w*.36+j*a.w*.72/31,top+.04,z-a.d*.3,.002,.06,a.d*.14);
  for(let side of [-1,1])for(let j=0;j<22;j++)b(steel,a.x+(j/21-.5)*a.w,top+.066,z+side*a.d*.49,.0018,.038,.002);
  if(a.kind==='tower'&&a.index%3!==0){
   // A setback crown changes the silhouette, with a glazed mechanical screen.
   b(black,a.x,top+.07,z,a.w*.6,.11,a.d*.6);
   for(let j=0;j<24;j++)b(a.index%2?bronze:steel,a.x-a.w*.3+j*a.w*.6/23,top+.074,z+a.d*.302,.002,.115,.004);
   b(warm,a.x,top+.13,z+a.d*.3,a.w*.6,.004,.006);
  }
  // Balcony groups vary by block; railings, slab edges and vertical pickets are geometry.
  if(a.index%3===1){
   const floors=Math.max(4,Math.floor(a.h/.04));
   for(let f=3;f<floors;f++)for(let c=0;c<3;c++){
    const x=a.x+(c-1)*a.w*.27,yy=.12+f*.04,zz=z+a.d*.5+.022;
    b(concrete,x,yy,zz,a.w*.21,.004,.042);
    b(steel,x,yy+.021,zz+.021,a.w*.21,.002,.002);
    for(let j=0;j<9;j++)b(steel,x+(j/8-.5)*a.w*.21,yy+.012,zz+.021,.001,.019,.002);
   }
  }
  // Fine corner piers, podium cornices and vertical facade return edges.
  for(const sx of [-1,1])for(const sz of [-1,1])b(a.index%2?bronze:steel,a.x+sx*a.w*.499,.12+a.h/2,z+sz*a.d*.499,.006,a.h,.006);
  for(let j=0;j<3;j++)b(concrete,a.x,.285+j*.007,z+a.d*.552,a.w*1.045,.003,.045);
  const bays=Math.max(5,Math.round(a.w*12));
  for(let j=0;j<bays;j++){
   const x=a.x+(j+.5)*a.w/bays-a.w/2;
   b(steel,x,.18,z+a.d*.512,.0015,.12,.012);
   b(steel,x+.004,.171,z+a.d*.522,.001,.016,.002);
   if(j%3===0)b(signMat,x,.272,z+a.d*.561,a.w/bays*.85,.024,.002);
   for(let k=0;k<4;k++)b(concrete,x,.116-k*.003,z+a.d*.568+k*.009,a.w/bays*.72,.003,.009);
  }
  // Terraces add planting beds and shrub clusters rather than flat rooftop color.
  if(a.h<.65){for(let i=0;i<7;i++){
   const x=a.x+(i/6-.5)*a.w*.65,zz=z-a.d*.2;
   b(concrete,x,top+.022,zz,.033,.022,.052);
   for(let k=0;k<4;k++)add(leaf,green,[x+(hash(seed+i+k)-.5)*.025,top+.042,zz+(hash(seed+i+k+30)-.5)*.03],[.018,.015,.018]);
  }}
 }
 // Traditional buildings: stone courses, lattices, gallery rails and bracket clusters.
 for(const [cx,rawY,w,d] of [[-.51,1.67,.49,.36],[-1.78,1.69,.61,.44]]){
  const z=-rawY;
  for(let side of [-1,1]){
   for(let row=0;row<6;row++)for(let j=0;j<18;j++){
    const x=cx+(j/18-.5)*w*.89+(row%2?w*.89/36:0);
    b(concrete,x,.046+row*.009,z+side*d*.452,w*.89/18*.92,.007,.001);
   }
   for(let j=0;j<8;j++){
    const x=cx+(j/7-.5)*w*.68,zz=z+side*d*.307;
    for(let k=0;k<5;k++)b(woodMaterial(),x+(k/4-.5)*w*.058,.185,zz,.0013,.064,.003);
    for(let k=0;k<6;k++)b(woodMaterial(),x,.154+k*.012,zz,w*.062,.0013,.003);
    // Dou-gong brackets built as interlocking short beams below the eaves.
    for(let tier=0;tier<4;tier++){
     b(bronze,x,.225+tier*.006,z+side*(d*.31+tier*.004),.021+tier*.008,.004,.019);
     b(woodMaterial(),x,.228+tier*.006,z+side*d*.315,.006,.003,.03+tier*.009);
    }
   }
   for(let j=0;j<28;j++){
    const x=cx+(j/27-.5)*w*.84;
    b(steel,x,.12,z+side*d*.43,.002,.034,.003);
   }
   b(bronze,cx,.138,z+side*d*.43,w*.88,.003,.004);
   b(bronze,cx,.107,z+side*d*.43,w*.88,.003,.004);
  }
  for(let step=0;step<9;step++)b(concrete,cx,.023+step*.005,z+d*.48+(8-step)*.008,w*.25,.006,.011);
  for(let level=0;level<3;level++){
   const k=1-level*.23,y=.255+level*.067;
   // Under-eave rafters and tile end caps follow all four roof edges.
   for(let side of [-1,1])for(let j=0;j<52;j++){
    const x=cx+(j/51-.5)*w*k;
    b(woodMaterial(),x,y-.005,z+side*d*k*.43,.002,.004,d*k*.15);
    add(cylinder,bronze,[x,y+.004,z+side*d*k*.501],[.0015,.002,.0015],[Math.PI/2,0,0]);
   }
   for(const sx of [-1,1])for(const sz of [-1,1])for(let j=0;j<18;j++){
    const t=j/17;
    b(bronze,cx+sx*w*k*.5*t,y+.072*k*Math.pow(1-t,1.5)+.004,z+sz*d*k*.5*t,.004,.004,.006);
   }
  }
 }
 function woodMaterial(){return bronze;}
 // A crisp central promenade replaces only a thin, reversible band of scanned ground.
 const pavement=mat(0x34373a,0x030507,.4,.25),lane=mat(0xa09b87,0x191711,.7,.1);
 for(const [center,length] of [[1.025,.55],[3.25,2.4]])b(pavement,-.49,.067,-center,.25,.009,length);
 for(const side of [-1,1]){
  for(const [center,length] of [[1.025,.55],[3.25,2.4]])b(concrete,-.49+side*.15,.079,-center,.045,.018,length);
  for(let j=0;j<190;j++){const yy=.75+j*.0197;if(yy>1.3&&yy<2.05)continue;b(steel,-.49+side*.151,.089,-.75-j*.0197,.045,.001,.001);}
  for(const [center,length] of [[1.025,.55],[3.25,2.4]])b(lane,-.49+side*.115,.073,-center,.002,.001,length);
 }
 for(let i=0;i<44;i++){const yy=.78+i*.084;if(yy>1.28&&yy<2.09)continue;b(lane,-.49,.074,-.78-i*.084,.002,.001,.034);}
 for(let i=0;i<18;i++){
  const zz=-1-i*.19;if(-zz>1.24&&-zz<2.16)continue;
  for(const side of [-1,1]){
   const x=-.49+side*.168;
   add(cylinder,steel,[x,.15,zz],[.002,.14,.002]);b(steel,x-side*.013,.219,zz,.03,.003,.004);b(warm,x-side*.026,.216,zz,.012,.003,.005);
   b(concrete,x,.092,zz+.045,.045,.018,.045);
   add(cylinder,bronze,[x,.14,zz+.045],[.003,.08,.003]);
   for(let k=0;k<90;k++)add(leaf,green,[x+(hash(i*33+k)-.5)*.06,.19+hash(i+k)*.032,zz+.045+(hash(i*27+k)-.5)*.052],[.006,.007,.006]);
  }
 }
 const carColors=[mat(0x6c737c,0x0d1117,.2,.75),mat(0x352421,0x050302,.3,.6),mat(0x273c50,0x040a13,.22,.65)];
 for(let i=0;i<35;i++){
  const side=i%2?1:-1,x=-.49+side*.06,z=-.9-hash(i+331)*3.25,y=.083;if(-z>1.24&&-z<2.15)continue;
  b(carColors[i%3],x,y+.012,z,.027,.017,.063);b(black,x,y+.025,z-.003,.023,.012,.032);
  for(const sx of [-1,1])for(const sz of [-1,1])add(cylinder,black,[x+sx*.014,y+.008,z+sz*.019],[.006,.003,.006],[0,0,Math.PI/2]);
  for(const sx of [-1,1]){b(cool,x+sx*.008,y+.013,z+side*.032,.006,.005,.001);b(red,x+sx*.008,y+.013,z-side*.032,.006,.004,.001);}
 }
 for(const v of batches.values()){const mesh=new THREE.InstancedMesh(v.geo,v.material,v.rows.length);v.rows.forEach((m,i)=>mesh.setMatrixAt(i,m));group.add(mesh);triangles+=(v.geo.index?v.geo.index.count:v.geo.attributes.position.count)/3*v.rows.length;components+=v.rows.length;}
 return {group,triangles,components};
};
