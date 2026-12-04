/**
 * GEOMETRY LAB
 * Reusable sculpting functions for the small physical objects in Serenity.
 * Units are deliberately metric-ish so the camera and light rig stay consistent.
 */
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const TAU=Math.PI*2;

export function roundedBox(THREE,width,height,depth,radius=0.12,segments=5){
 const w=width/2,h=height/2,d=depth/2,r=Math.min(radius,w*.95,h*.95,d*.95);
 const s=new THREE.Shape();
 s.moveTo(-w+r,-d);
 s.lineTo(w-r,-d);s.quadraticCurveTo(w,-d,w,-d+r);
 s.lineTo(w,d-r);s.quadraticCurveTo(w,d,w-r,d);
 s.lineTo(-w+r,d);s.quadraticCurveTo(-w,d,-w,d-r);
 s.lineTo(-w,-d+r);s.quadraticCurveTo(-w,-d,-w+r,-d);
 const geometry=new THREE.ExtrudeGeometry(s,{
  depth:height-2*r,
  bevelEnabled:true,
  bevelSegments:segments,
  steps:1,
  bevelSize:r*.42,
  bevelThickness:r*.45,
  curveSegments:segments*2
 });
 geometry.translate(0,0,-(height-2*r)/2);
 geometry.rotateX(-Math.PI/2);
 geometry.computeVertexNormals();
 return geometry;
}

export function smoothSphere(THREE,radius=1,width=48,height=32){
 return new THREE.SphereGeometry(radius,width,height);
}

export function makeTorus(THREE,radius,tube,radial=14,tubular=80){
 return new THREE.TorusGeometry(radius,tube,radial,tubular);
}

export function makeTube(THREE,points,radius=0.018,segments=64){
 if(!points||points.length<2)return new THREE.BufferGeometry();
 const curve=new THREE.CatmullRomCurve3(points.map(p=>p.isVector3?p:new THREE.Vector3(p.x,p.y,p.z)));
 return new THREE.TubeGeometry(curve,segments,radius,8,false);
}

export function makeLeafGeometry(THREE,length=.8,width=.28){
 const shape=new THREE.Shape();
 shape.moveTo(0,0);
 shape.bezierCurveTo(-width*.6,length*.18,-width*.65,length*.78,0,length);
 shape.bezierCurveTo(width*.65,length*.78,width*.6,length*.18,0,0);
 const geometry=new THREE.ShapeGeometry(shape,28);
 const position=geometry.attributes.position;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i);
  const ridge=Math.sin((y/length)*Math.PI);
  position.setZ(i,(1-Math.abs(x)/(width*.65))*ridge*.045);
 }
 position.needsUpdate=true;
 geometry.computeVertexNormals();
 return geometry;
}

export function makeGemGeometry(THREE,radius=1,detail=1,seed=1){
 const geometry=new THREE.IcosahedronGeometry(radius,detail);
 const position=geometry.attributes.position;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  const wave=Math.sin((x*7+seed)*2.3)*Math.cos((y*5-seed)*1.7)*Math.sin((z*6+seed)*2.1);
  const factor=1+wave*.035;
  position.setXYZ(i,x*factor,y*factor,z*factor);
 }
 geometry.computeVertexNormals();
 return geometry;
}

export function makeRippledPlane(THREE,width=5,depth=4,cols=80,rows=64){
 const geometry=new THREE.PlaneGeometry(width,depth,cols,rows);
 geometry.rotateX(-Math.PI/2);
 const position=geometry.attributes.position;
 const base=new Float32Array(position.array);
 geometry.userData.basePositions=base;
 geometry.userData.width=width;
 geometry.userData.depth=depth;
 return geometry;
}

export function sculptSurface(geometry,centerX,centerZ,radius,depth,falloff="smooth"){
 const position=geometry.attributes.position;
 const base=geometry.userData.basePositions;
 if(!base)return;
 for(let i=0;i<position.count;i++){
  const x=base[i*3],z=base[i*3+2];
  const distance=Math.hypot(x-centerX,z-centerZ);
  if(distance>radius)continue;
  const weight=1-smooth(0,radius,distance);
  const index=i*3+1;
  const target=base[index]-depth*weight;
  position.array[index]=clamp(target,-.6,.6);
 }
 position.needsUpdate=true;
 geometry.computeVertexNormals();
}

export function makeWoodGrainGeometry(THREE,width,depth,lines=50){
 const group=new THREE.Group();
 const material=new THREE.MeshStandardMaterial({color:"#9b795b",roughness:.8});
 for(let i=0;i<lines;i++){
  const x=-width/2+(i/(lines-1))*width;
  const points=[];
  for(let step=0;step<=30;step++){
   const z=-depth/2+(step/30)*depth;
   const wave=Math.sin(step*.36+i*.31)*.018+Math.sin(step*.11+i)*.012;
   points.push(new THREE.Vector3(x+wave,.007,z));
  }
  const curve=new THREE.CatmullRomCurve3(points);
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,50,.0015,3,false),material);
  group.add(mesh);
 }
 return group;
}

export function makeFiberGeometry(THREE,width,depth,count=1800,seed=2){
 const random=seededRandom(seed);
 const geometry=new THREE.BufferGeometry();
 const positions=new Float32Array(count*2*3);
 const colors=new Float32Array(count*2*3);
 const indices=[];
 const palette=["#eee4d4","#d7c5b5","#b9a89d","#c7b9c7","#e4d4c7"].map(color=>new THREE.Color(color));
 for(let i=0;i<count;i++){
  const x=(random()-.5)*width,z=(random()-.5)*depth;
  const length=.022+random()*.055;
  const direction=(random()-.5)*.09;
  const index=i*6;
  positions[index]=x;positions[index+1]=.012;positions[index+2]=z;
  positions[index+3]=x+direction;positions[index+4]=length;positions[index+5]=z+direction;
  const color=palette[Math.floor(random()*palette.length)];
  color.toArray(colors,index);color.toArray(colors,index+3);
 }
 geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 geometry.setAttribute("color",new THREE.BufferAttribute(colors,3));
 return geometry;
}

export function seededRandom(seed=1){
 let state=seed>>>0;
 return ()=>{
  state+=0x6D2B79F5;
  let value=state;
  value=Math.imul(value^(value>>>15),value|1);
  value^=value+Math.imul(value^(value>>>7),value|61);
  return ((value^(value>>>14))>>>0)/4294967296;
 };
}

export function makeRoundedTray(THREE,materialLab,finish,width=5,depth=3,wallHeight=.42){
 const group=new THREE.Group();
 const base=new THREE.Mesh(roundedBox(THREE,width,.18,depth,.13,6),materialLab.create(finish));
 base.position.y=-.08;base.receiveShadow=true;group.add(base);
 const wallMaterial=materialLab.create({...finish,color:"#8d7965",roughness:Math.max(.4,finish.roughness)});
 const walls=[
  {x:0,y:wallHeight/2,z:-depth/2,w:width,h:wallHeight,d:.12},
  {x:0,y:wallHeight/2,z:depth/2,w:width,h:wallHeight,d:.12},
  {x:-width/2,y:wallHeight/2,z:0,w:.12,h:wallHeight,d:depth},
  {x:width/2,y:wallHeight/2,z:0,w:.12,h:wallHeight,d:depth}
 ];
 walls.forEach(wall=>{
  const mesh=new THREE.Mesh(roundedBox(THREE,wall.w,wall.h,wall.d,.04,3),wallMaterial.clone());
  mesh.position.set(wall.x,wall.y,wall.z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 });
 return group;
}

export function makeCylinder(THREE,radiusTop,radiusBottom,height,segments=48){
 const geometry=new THREE.CylinderGeometry(radiusTop,radiusBottom,height,segments,1,false);
 geometry.computeVertexNormals();
 return geometry;
}

export function makeLathedCup(THREE,profile,segments=56){
 const points=profile.map(([radius,y])=>new THREE.Vector2(radius,y));
 const geometry=new THREE.LatheGeometry(points,segments);
 geometry.computeVertexNormals();
 return geometry;
}

export function makeBeveledTile(THREE,size=.34,height=.08,bevel=.025){
 return roundedBox(THREE,size,height,size,bevel,4);
}

export function makeSoapCurl(THREE,radius=.08,length=.72){
 const points=[];
 for(let i=0;i<=40;i++){
  const t=i/40;
  const angle=t*Math.PI*5;
  const r=radius*(1-t*.35);
  points.push(new THREE.Vector3(Math.cos(angle)*r,t*length,Math.sin(angle)*r));
 }
 return makeTube(THREE,points,.012,160);
}

export function makeRippleRing(THREE,radius=.7,amplitude=.035,segments=160){
 const points=[];
 for(let i=0;i<=segments;i++){
  const angle=i/segments*TAU;
  const r=radius+Math.sin(angle*11)*amplitude;
  points.push(new THREE.Vector3(Math.cos(angle)*r,.012,Math.sin(angle)*r));
 }
 return makeTube(THREE,points,.012,segments*2);
}
