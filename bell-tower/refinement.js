/* Authored architectural refinement, fitted to the supplied world's central district.
   This is an artistic geometry layer, not recovered survey detail. */
window.XIAN_REFINEMENT_REGIONS=[[-1.36,2.79,.5,.36,.03,1.08],[-.015,3.34,.29,.25,.03,1.3],[-1.065,3.98,.2,.3,.08,1.65],[-.51,1.67,.29,.23,-.18,.35],[-1.78,1.69,.36,.29,-.18,.3]];
window.XIAN_REFINEMENT_REGIONS.push(...window.XIAN_DISTRICT_BUILDINGS.map(a=>[a.x,a.y,a.w*.54,a.d*.54,-.29,Math.max(.36,a.h-.24)]));
window.buildXianRefinement=function(THREE){
 const group=new THREE.Group();let buildingCount=5;group.name='Authored architectural refinement';
 let triangles=0,instances=0;const palette={};
 const solid=(name,color,emissive=0,metalness=.4,roughness=.45)=>palette[name]||(palette[name]=new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:1,metalness,roughness}));
 const glass=solid('glass',0x132230,0x09121e,.6,.25),frame=solid('frame',0x4d5964,0x101314,.75,.35),gold=solid('gold',0x9f8155,0x7e571d,.65,.32),wood=solid('wood',0x38251d,0x160c06,.1,.8),stone=solid('stone',0x20252e,0x05080a,.1,.8);
 const lights=[solid('window0',0x262b2d,0x090c10),solid('window1',0x363633,0x6c491e),solid('window2',0x384b5b,0x244468),solid('window3',0x5d5b4e,0xb88a43)];
 const blue=solid('blue',0x356c83,0x237da8,.5,.25),warm=solid('warm',0x916f41,0xac783c,.4,.3);
 const batches=new Map();const box=new THREE.BoxGeometry(1,1,1,2,2,2),matrix=new THREE.Matrix4(),q=new THREE.Quaternion();
 const add=(geo,mat,pos,scale=[1,1,1],rotation=[0,0,0])=>{
  const key=geo.uuid+'|'+mat.uuid;if(!batches.has(key))batches.set(key,{geo,mat,rows:[]});
  q.setFromEuler(new THREE.Euler(...rotation));matrix.compose(new THREE.Vector3(...pos),q,new THREE.Vector3(...scale));batches.get(key).rows.push(matrix.clone());
 };
 const b=(mat,x,y,z,w,h,d,ry=0)=>add(box,mat,[x,y,z],[w,h,d],[0,ry,0]);
 function tower(cx,rawY,w,d,h,cols,rows,style,variant=0){
  const cz=-rawY,base=.12;
  const shell=variant===1?solid('warmStone',0x574a37,0x14100b,.15,.7):variant===2?solid('silverStone',0x424d5c,0x0b1119,.4,.5):glass;
  b(shell,cx,base+h/2,cz,w,h,d);
  b(stone,cx,base+.06,cz,w*1.08,.12,d*1.08);
  // Recessed window cells with physical perimeter frames and deep jambs.
  for(let side=0;side<4;side++){
   const wide=side%2?d:w,n=side%2?Math.max(9,Math.round(cols*d/w)):cols;
   for(let c=0;c<n;c++)for(let r=0;r<rows;r++){
    const dx=wide/n,dy=(h-.14)/rows,u=(c+.5)*dx-wide/2,yy=base+.1+(r+.5)*dy;
    const hash=(Math.sin((c+side*19+cx*31)*91.37+r*12.13)*43758.54)%1;
    const index=Math.abs(hash)>.9?3:Math.abs(hash)>.81?2:Math.abs(hash)>.64?1:0;
    if(side===0||side===2){const z=cz+(side===0?1:-1)*(d/2+.001);b(variant===1&&index===2?lights[1]:lights[index],cx+u,yy,z,dx*.82,dy*.73,.003);b(frame,cx+u-dx*.46,yy,z+.001,dx*.06,dy,.005);b(frame,cx+u,yy-dy*.46,z+.001,dx,dy*.065,.005);}
    else{const x=cx+(side===1?1:-1)*(w/2+.001);b(variant===1&&index===2?lights[1]:lights[index],x,yy,cz+u,.003,dy*.73,dx*.82);b(frame,x+.001,yy,cz+u-dx*.46,.005,dy,dx*.06);b(frame,x+.001,yy-dy*.46,cz+u,.005,dy*.065,dx);}
   }
   for(let k=0;k<=n;k++){
    const u=k*wide/n-wide/2;
    if(side%2===0)b(style==='vertical'?warm:frame,cx+u,base+h/2,cz+(side===0?1:-1)*(d/2+.005),.0025,h,.004);
    else b(style==='vertical'?warm:frame,cx+(side===1?1:-1)*(w/2+.005),base+h/2,cz+u,.004,h,.0025);
   }
  }
  for(let i=0;i<3;i++){b(frame,cx,base+h+.012*i,cz,w*(1-.06*i),.009,d*(1-.06*i));}
  for(let side of [-1,1]){b(variant===1?warm:blue,cx,base+h+.017,cz+side*d*.47,w,.008,.005);b(variant===1?warm:blue,cx+side*w*.47,base+h+.017,cz,.005,.008,d);}
  // Roof plant, vents and screen ribs; every part casts a distinct silhouette.
  for(let x=0;x<4;x++)for(let z=0;z<3;z++){
   const px=cx-w*.29+x*w*.18,pz=cz-d*.24+z*d*.22;
   b(stone,px,base+h+.036,pz,w*.1,.04,d*.12);
   for(let j=0;j<6;j++)b(frame,px-w*.047+j*w*.016,base+h+.058,pz,.001,.003,d*.105);
  }
 }
 tower(-1.36,2.79,.86,.57,1.1,27,38,'grid');
 tower(-.015,3.34,.46,.4,1.25,18,42,'vertical');
 // A rounded landmark tower with a ribbed facade, crown and spire.
 const cyl=new THREE.CylinderGeometry(1,1,1,96,32,false);
 add(cyl,glass,[-1.065,.84,-3.98],[.145,1.42,.145]);
 for(let i=0;i<80;i++){
  const a=i/80*Math.PI*2,x=-1.065+Math.sin(a)*.147,z=-3.98+Math.cos(a)*.147;
  b(frame,x,.84,z,.0015,1.42,.0015,a);
  for(let floor=0;floor<48;floor++){
   const lit=(i*71+floor*43)%17>12?warm:glass;
   b(lit,x,.16+floor*.029,z,.008,.019,.003,a);
  }
 }
 const torus=new THREE.TorusGeometry(1, .012,8,96);
 for(let floor=0;floor<24;floor++)add(torus,frame,[-1.065,.18+floor*.057,-3.98],[.147,.147,.147],[Math.PI/2,0,0]);
 add(new THREE.ConeGeometry(1,1,96,20),frame,[-1.065,1.61,-3.98],[.155,.17,.155]);
 add(new THREE.CylinderGeometry(.002,.003,.18,16,8),warm,[-1.065,1.78,-3.98]);
 function roofGeometry(w,d,rise){
  const grid=52,positions=[],uvs=[],indices=[];
  for(let iz=0;iz<=grid;iz++)for(let ix=0;ix<=grid;ix++){
   const x=(ix/grid-.5)*2,z=(iz/grid-.5)*2,t=Math.max(Math.abs(x),Math.abs(z));
   const y=rise*Math.pow(1-t,1.5)+rise*.2*Math.pow(Math.abs(x*z),4);
   positions.push(x*w/2,y,z*d/2);uvs.push(ix/grid,iz/grid);
  }
  for(let z=0;z<grid;z++)for(let x=0;x<grid;x++){const a=z*(grid+1)+x;indices.push(a,a+grid+1,a+1,a+1,a+grid+1,a+grid+2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 const tile=solid('tile',0x7e6945,0x4d3211,.45,.55);tile.side=THREE.DoubleSide;
 const pipe=new THREE.CylinderGeometry(1,1,1,10,2);
 function pavilion(cx,rawY,w,d){
  const z=-rawY,base=.11;
  b(stone,cx,.085,z,w*.9,.1,d*.9);b(wood,cx,.18,z,w*.64,.16,d*.6);
  for(let side of [-1,1])for(let j=0;j<8;j++){
   const x=cx+(j/7-.5)*w*.68;b(gold,x,.19,z+side*d*.34,.003,.16,.003);
   b(warm,x,.185,z+side*d*.301,w*.065,.065,.002);
  }
  for(let level=0;level<3;level++){
   const k=1-level*.23,y=.255+level*.067,ww=w*k,dd=d*k;
   const geo=roofGeometry(ww,dd,.072*k);add(geo,tile,[cx,y,z]);
   for(let s of [-1,1]){b(gold,cx,y+.002,z+s*dd*.49,ww,.003,.004);b(gold,cx+s*ww*.49,y+.002,z,.004,.003,dd);}
   // Individual curved tile channels arranged on each sloping roof face.
   for(let side=0;side<4;side++)for(let row=0;row<10;row++)for(let col=0;col<28;col++){
    const t=(row+.5)/10,u=(col+.5)/28-.5;
    const radial=.13+(1-t)*.87,yy=y+.072*k*Math.pow(1-radial,1.5);
    const x=side%2?cx+(side===1?1:-1)*ww*.5*radial:cx+u*ww*radial;
    const zz=side%2?z+u*dd*radial:z+(side===0?1:-1)*dd*.5*radial;
    add(pipe,tile,[x,yy+.001,zz],[.001,.012*k,.001],[side%2?0:Math.PI/2,0,side%2?Math.PI/2:0]);
   }
   b(gold,cx,y+.073*k,z,ww*.35,.004,.006);
  }
 }
 pavilion(-.51,1.67,.49,.36);pavilion(-1.78,1.69,.61,.44);

 for(const a of window.XIAN_DISTRICT_BUILDINGS){
  const variant=a.index%3,cols=Math.max(10,Math.round(a.w*25)),rows=Math.max(9,Math.round(a.h*27));
  tower(a.x,a.y,a.w,a.d,a.h,cols,rows,a.index%4===0?'vertical':'grid',variant);buildingCount++;
  const z=-a.y,top=.12+a.h;
  // Ground-floor shop bays, continuous canopies and framed entrances.
  const bays=Math.max(5,Math.round(a.w*12));
  for(let j=0;j<bays;j++){
   const x=a.x+(j+.5)*a.w/bays-a.w/2;
   b(glass,x,.19,z+a.d*.505,a.w/bays*.78,.13,.008);
   b(gold,x,.265,z+a.d*.515,a.w/bays*.82,.008,.006);
   b(frame,x,.123,z+a.d*.55,a.w/bays*.8,.009,.05);
  }
  b(stone,a.x,.285,z+a.d*.55,a.w*1.04,.018,.11);
  // Parapets have an actual inner edge rather than a flat rooftop texture.
  for(const side of [-1,1]){
   b(frame,a.x,top+.05,z+side*a.d*.49,a.w,.025,.006);
   b(frame,a.x+side*a.w*.49,top+.05,z,.006,.025,a.d);
  }
  if(a.kind==='mall'){
   for(let f=1;f<6;f++)for(const side of [-1,1]){
    b(warm,a.x,.15+a.h*f/6,z+side*a.d*.505,a.w,.005,.008);
    b(warm,a.x+side*a.w*.505,.15+a.h*f/6,z,.008,.005,a.d);
   }
   // A glazed skylight with closely spaced physical trusses.
   b(glass,a.x,top+.033,z,a.w*.5,.018,a.d*.52);
   for(let j=0;j<28;j++)b(frame,a.x-a.w*.25+j*a.w*.5/27,top+.045,z,.002,.006,a.d*.52);
  }else if(a.index%4===1){
   b(stone,a.x,top+.073,z,a.w*.38,.085,a.d*.38);
   for(let j=0;j<16;j++)b(frame,a.x-a.w*.19+j*a.w*.38/15,top+.12,z,.002,.006,a.d*.36);
  }
 }
 for(const batch of batches.values()){
  const inst=new THREE.InstancedMesh(batch.geo,batch.mat,batch.rows.length);batch.rows.forEach((m,i)=>inst.setMatrixAt(i,m));group.add(inst);
  triangles+=(batch.geo.index?batch.geo.index.count:batch.geo.attributes.position.count)/3*batch.rows.length;instances+=batch.rows.length;
 }
 return {group,stats:{triangles,components:instances,buildings:buildingCount,authored:true},materials:palette};
};
