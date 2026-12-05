/**
 * TOY FOUNDRY
 * Builds the physical props for each toy. Each mesh is authored in world units
 * around the same tabletop, then tagged with semantic interaction metadata.
 */
import {
 roundedBox,smoothSphere,makeTorus,makeTube,makeLeafGeometry,makeGemGeometry,
 makeRippledPlane,makeBeveledTile,makeCylinder,makeLathedCup,makeSoapCurl,
 seededRandom
} from "./geometry-lab.js";
import {finishesFor} from "./finish-library.js";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(r,a,b)=>a+r()*(b-a);
const PALETTE={
 ink:"#26332c",wood:"#a98767",cream:"#f1eadc",shadow:"#625d52",
 gold:"#bca06f",steel:"#87959b",white:"#f8f6ee",
 blush:"#d99ba8",mint:"#a8cec0",blue:"#a6bed7",lilac:"#c2b0d8"
};

export class ToyFoundry{
 constructor(THREE,materialLab){
  this.THREE=THREE;this.materialLab=materialLab;this.random=seededRandom(17);
  this.scene=null;this.current=null;
 }
 material(gameId,index=0){
  const list=finishesFor(gameId);
  return this.materialLab.create(list[index%list.length]);
 }
 accent(color,roughness=.35,metalness=0,coat=.35){
  return new this.THREE.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:coat,clearcoatRoughness:.24});
 }
 basic(color,roughness=.55){
  return new this.THREE.MeshStandardMaterial({color,roughness,metalness:.02});
 }
 mesh(geometry,material,group,position=[0,0,0],meta={}){
  const object=new this.THREE.Mesh(geometry,material);
  object.position.set(...position);object.castShadow=true;object.receiveShadow=true;
  object.userData={...meta};
  group.add(object);
  if(meta.finishable)this.current.finishables.push(object);
  if(meta.interactive)this.current.interactive.push(object);
  if(meta.dynamic)this.current.dynamics.push(object);
  return object;
 }
 rounded(group,gameId,w,h,d,r,pos,meta={},finishIndex=0){
  return this.mesh(roundedBox(this.THREE,w,h,d,r,5),this.material(gameId,finishIndex),group,pos,meta);
 }
 sphere(group,gameId,r,pos,meta={},finishIndex=0,scale=[1,1,1]){
  const mesh=this.mesh(smoothSphere(this.THREE,r,40,28),this.material(gameId,finishIndex),group,pos,meta);
  mesh.scale.set(...scale);return mesh;
 }
 cylinder(group,rTop,rBottom,height,pos,material,segments=48,meta={}){
  return this.mesh(makeCylinder(this.THREE,rTop,rBottom,height,segments),material,group,pos,meta);
 }
 addWoodBase(group,width=6,depth=4){
  const wood=this.accent("#8c6c4e",.63,0,.16);
  const edge=this.accent("#b08c67",.43,0,.28);
  this.mesh(roundedBox(this.THREE,width,.22,depth,.14,7),wood,group,[0,-.5,0],{role:"display-plinth"});
  this.mesh(roundedBox(this.THREE,width*.96,.035,depth*.96,.08,5),edge,group,[0,-.375,0],{role:"inlay"});
  const foot=this.accent("#484b43",.46,.12,.18);
  for(const x of [-width*.37,width*.37])for(const z of [-depth*.36,depth*.36]){
   this.mesh(roundedBox(this.THREE,.34,.17,.34,.07,4),foot,group,[x,-.67,z],{role:"plinth-foot"});
  }
 }
 addLabel(group,text,position=[0,-.33,1.86],color="#f2e6d3"){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext("2d");ctx.clearRect(0,0,512,128);
  ctx.fillStyle=color;ctx.font="500 38px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(text.toUpperCase(),256,64);
  const texture=new this.THREE.CanvasTexture(canvas);texture.colorSpace=this.THREE.SRGBColorSpace;
  const material=new this.THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const plate=this.mesh(new this.THREE.PlaneGeometry(2.2,.42),material,group,position,{role:"engraved-title"});
  return plate;
 }
 build(gameId,scene,finishIndex=0){
  this.scene=scene;
  const group=new this.THREE.Group();
  group.name="toy-"+gameId;
  this.current={id:gameId,group,interactive:[],dynamics:[],finishables:[],paintMarks:[],deformations:[],rakeLines:[],progress:0,finishIndex};
  this.addWoodBase(group,gameId==="keyboard"?7:6,gameId==="keyboard"?3.6:4);
  const builder=this["build_"+gameId]||this.build_bubble;
  builder.call(this,group,finishIndex);
  scene.add(group);
  group.position.y=.05;
  this.current.group=group;
  return this.current;
 }
 addBubble(group,id,x,z,radius,done=false,index=0){
  const material=this.material(id,index);
  const bubble=this.mesh(smoothSphere(this.THREE,radius,40,28),material,group,[x,-.12,z],{
   interactive:true,kind:"bubble",index,finishable:true,homeY:-.12,pressed:false
  });
  bubble.scale.y=.42;
  const highlight=this.mesh(
   smoothSphere(this.THREE,radius*.12,16,10),
   new this.THREE.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.7}),
   group,[x-radius*.28,-.035,z-radius*.28],{role:"specular-highlight"}
  );
  highlight.scale.set(1,.25,1);
  return bubble;
 }
 build_bubble(group){
  const board=this.rounded(group,"bubble",5.6,.22,3.2,.12,[0,-.27,0],{role:"polycarbonate-sheet",finishable:true});
  board.material.roughness=.18;
  const cols=9,rows=5,spacingX=.58,spacingZ=.55;
  const width=(cols-1)*spacingX,depth=(rows-1)*spacingZ;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   this.addBubble(group,"bubble",-width/2+c*spacingX,-depth/2+r*spacingZ,.22,false,(r*cols+c)%24);
  }
  this.addLabel(group,"Air pocket study",[0,-.36,1.72]);
 }
 build_popit(group){
  this.rounded(group,"popit",5.65,.4,3.35,.36,[0,-.15,0],{role:"silicone-board",finishable:true});
  const cols=7,rows=5,spacingX=.7,spacingZ=.59;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const x=(c-3)*spacingX,z=(r-2)*spacingZ;
   const rim=this.mesh(new this.THREE.TorusGeometry(.255,.055,16,48),this.accent("#7c8e80",.42),group,[x,-.03,z],{role:"raised-silicone-rim"});
   rim.rotation.x=Math.PI/2;
   this.addBubble(group,"popit",x,z,.245,false,(r*cols+c)%24);
  }
  this.addLabel(group,"Soft press / series 04",[0,-.36,1.72]);
 }
 build_buttons(group){
  const cols=6,rows=4,spaceX=.82,spaceZ=.72;
  this.rounded(group,"buttons",5.8,.35,3.4,.34,[0,-.18,0],{role:"button-board",finishable:true});
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const mesh=this.rounded(group,"buttons",.62,.38,.53,.14,[(c-2.5)*spaceX,-.01,(r-1.5)*spaceZ],{
    interactive:true,kind:"button",index:r*cols+c,finishable:true,homeY:-.01,pressed:false
   },(r*cols+c)%24);
   mesh.userData.buttonColor=["#e6a8b2","#a6cdbb","#a7bdd9","#d3c1e4","#e5c493"][((r*cols+c)*7)%5];
   mesh.material.color.set(mesh.userData.buttonColor);
   const cap=this.mesh(roundedBox(this.THREE,.55,.035,.46,.1,4),this.accent("#f7f1e7",.29,0,.55),group,[mesh.position.x,.2,mesh.position.z],{role:"button-cap-detail"});
  }
  this.addLabel(group,"Tactile controls",[0,-.36,1.72]);
 }
 build_keyboard(group){
  this.rounded(group,"keyboard",6.55,.36,3.25,.2,[0,-.18,0],{role:"keyboard-case",finishable:true});
  const keys=["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"];
  const rows=[-1.02,-.32,.38];
  const noteNames=["C","D","E","F","G","A","B"];
  let index=0;
  keys.forEach((row,r)=>{
   const offset=r===1?.25:r===2?.62:0;
   for(let c=0;c<row.length;c++){
    const x=(c-(row.length-1)/2)*.62+offset;
    const key=this.rounded(group,"keyboard",.52,.26,.55,.075,[x,.07,rows[r]],{
     interactive:true,kind:"key",index:index++,note:noteNames[(c+r*2)%7],homeY:.07,finishable:true
    },index%24);
    key.rotation.x=-.035;
    const legend=this.addKeyLegend(group,row[c],x,.205,rows[r]);
   }
  });
  const space=this.rounded(group,"keyboard",2.8,.22,.48,.08,[0,.08,1.1],{
   interactive:true,kind:"key",index:99,note:"C",homeY:.08,finishable:true
  },7);
  this.addKeyLegend(group,"SPACE",0,.205,1.1,.22);
  this.addLabel(group,"Studio keys / 88",[0,-.36,1.72]);
 }
 addKeyLegend(group,text,x,y,z,size=.16){
  const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#586258";ctx.font="600 47px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,64,64);
  const texture=new this.THREE.CanvasTexture(canvas);
  const material=new this.THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const mesh=this.mesh(new this.THREE.PlaneGeometry(size,size),material,group,[x,y,z],{role:"key-legend"});
  mesh.rotation.x=-Math.PI/2;
  return mesh;
 }
 build_slime(group){
  const jar=this.mesh(new this.THREE.CylinderGeometry(1.65,1.52,.22,80,1,true),this.accent("#d2e1dc",.14,0,.7),group,[0,-.22,0],{role:"glass-petri-dish"});
  const base=this.mesh(new this.THREE.CylinderGeometry(1.5,1.5,.12,80),this.accent("#e5e8dc",.26,0,.5),group,[0,-.32,0],{role:"dish-base"});
  const blobGeo=this.slimeGeometry(1.42,.42);
  const blob=this.mesh(blobGeo,this.material("slime",0),group,[0,-.04,0],{interactive:true,kind:"slime",finishable:true,dynamic:true,homeScale:1});
  const pearls=this.accent("#ffffff",.05,0,.8);
  const random=seededRandom(44);
  for(let i=0;i<45;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*1.18;
   const bead=this.mesh(smoothSphere(this.THREE,.018+random()*.025,12,8),pearls,group,[Math.cos(a)*r,.35+random()*.12,Math.sin(a)*r],{role:"air-bubble"});
  }
  this.addLabel(group,"Viscoelastic / 06",[0,-.36,1.72]);
 }
 slimeGeometry(radius,height){
  const T=this.THREE,geometry=new T.SphereGeometry(radius,96,64);
  const position=geometry.attributes.position;
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   const wave=Math.sin(x*7.4+z*2.3)*Math.cos(z*6.1-y*3.2)*.052 + Math.sin(x*13.2-z*5.4)*.009;
   const belly=Math.max(0,1-Math.abs(y))*height;
   const radial=1+wave-belly*.16;
   position.setXYZ(i,x*radial,y*(.55+belly*.15),z*radial);
  }
  geometry.computeVertexNormals();return geometry;
 }
 build_soap(group){
  const soap=this.rounded(group,"soap",3.35,.76,2.2,.28,[0,.05,0],{interactive:true,kind:"soap",finishable:true,dynamic:true});
  soap.rotation.x=-.08;soap.rotation.z=.035;
  const stamp=this.addLabel(group,"botanical cleansing",[0,-.36,1.72],"#f4e9df");
  stamp.scale.set(.9,.9,.9);
  const curlMaterial=this.material("soap",9);
  for(let i=0;i<9;i++){
   const curl=this.mesh(makeSoapCurl(this.THREE,.045+i*.003,.45+i*.035),curlMaterial.clone(),group,[-1.5+(i%3)*.24,.48,.95+Math.floor(i/3)*.18],{role:"soap-ribbon",dynamic:true});
   curl.rotation.x=Math.PI*.43+ i*.04;
   curl.rotation.z=i*.2;
  }
  for(let i=0;i<22;i++){
   const chip=this.mesh(new this.THREE.TetrahedronGeometry(.055+this.random()*.035,0),this.accent("#f3dbe0",.36,0,.3),group,[rand(this.random,-1.45,1.45),-.05,rand(this.random,-.85,.85)],{role:"soap-flake"});
  }
 }
 build_sand(group){
  const tray=this.rounded(group,"sand",5.5,.32,3.45,.32,[0,-.17,0],{role:"kinetic-sand-tray",finishable:true});
  const geo=makeRippledPlane(this.THREE,5.15,3.15,90,68);
  const sand=this.mesh(geo,this.material("sand",0),group,[0,.02,0],{interactive:true,kind:"sand",deformable:true,finishable:true});
  const edge=this.accent("#a9825c",.64,0,.12);
  for(let i=0;i<4;i++){
   const z=i<2?-1.55:1.55,x=i%2===0?0:2.55;
   const bar=this.mesh(roundedBox(this.THREE,i<2?5.2:.16,.08,i<2?.12:3.1,.04,3),edge,group,[x,.08,z],{role:"tray-rim"});
  }
  this.addLabel(group,"Kinetic mineral / 02",[0,-.36,1.72]);
 }
 build_carpet(group){
  this.rounded(group,"carpet",5.6,.28,3.5,.26,[0,-.2,0],{role:"loom-base"});
  const rug=this.mesh(roundedBox(this.THREE,5.3,.13,3.2,.22,6),this.material("carpet",0),group,[0,-.01,0],{interactive:true,kind:"carpet",finishable:true});
  const fiberGeo=new this.THREE.BufferGeometry();
  const fiberPos=[];
  const random=seededRandom(77);
  for(let i=0;i<2200;i++){
   const x=rand(random,-2.6,2.6),z=rand(random,-1.55,1.55),lean=rand(random,-.04,.04),height=rand(random,.025,.075);
   fiberPos.push(x,-.005,z,x+lean,height,z+lean);
  }
  fiberGeo.setAttribute("position",new this.THREE.Float32BufferAttribute(fiberPos,3));
  const fibers=new this.THREE.LineSegments(fiberGeo,new this.THREE.LineBasicMaterial({color:"#e9d8e3",transparent:true,opacity:.56}));
  fibers.position.y=.07;fibers.userData.role="velvet-fibers";group.add(fibers);
  this.current.dynamics.push(fibers);
  this.addLabel(group,"Velour sample / 19",[0,-.36,1.72]);
 }
 build_foam(group){
  const dish=this.mesh(new this.THREE.CylinderGeometry(1.75,1.7,.22,72),this.accent("#cfdedb",.23,0,.55),group,[0,-.25,0],{role:"foam-dish"});
  const random=seededRandom(23);
  for(let i=0;i<125;i++){
   const angle=random()*Math.PI*2,r=Math.sqrt(random())*1.48;
   const radius=.095+random()*.22;
   const foam=this.sphere(group,"foam",radius,[Math.cos(angle)*r,.08+random()*.23,Math.sin(angle)*r],{
    interactive:true,kind:"foam",index:i,dynamic:true,finishable:true
   },i%24,[1,rand(random,.72,1.08),1]);
  }
  this.addLabel(group,"Aerated foam / 03",[0,-.36,1.72]);
 }
 build_zen(group){
  this.rounded(group,"zen",5.55,.34,3.55,.3,[0,-.16,0],{role:"garden-tray",finishable:true});
  const bed=this.mesh(makeRippledPlane(this.THREE,5.2,3.2,70,56),this.material("zen",0),group,[0,.025,0],{interactive:true,kind:"zen-sand",finishable:true});
  const stoneColors=["#8d9b8c","#a6a79b","#7b8f88","#c2b5a0","#8995a0","#a3aa9d"];
  for(let i=0;i<9;i++){
   const stone=this.sphere(group,"zen",.2+this.random()*.16,[rand(this.random,-2.25,2.25),.15,rand(this.random,-1.3,1.3)],{
    interactive:true,kind:"stone",index:i,finishable:true
   },i%24,[1,.42,.78]);
   stone.material.color.set(stoneColors[i%stoneColors.length]);
   stone.rotation.y=this.random()*Math.PI;
  }
  const rake=this.rounded(group,"zen",.16,.13,1.28,.05,[0,.15,1.1],{interactive:true,kind:"rake",dynamic:true,finishable:true},3);
  rake.rotation.x=-.15;
  for(let i=0;i<9;i++){
   const tooth=this.mesh(new this.THREE.BoxGeometry(.035,.1,.22),this.accent("#8a6c4d",.52),group,[-.32+i*.08,.12,1.67],{role:"rake-tooth"});
  }
  this.addLabel(group,"Stillness / sand garden",[0,-.36,1.72]);
 }
 build_beads(group){
  this.rounded(group,"beads",5.6,.34,3.55,.3,[0,-.16,0],{role:"sorting-board"});
  const bowlColors=["#d889a5","#8fb4ce","#9fc09b","#b8a3d0","#d7b67f"];
  const bowlMaterials=bowlColors.map(color=>this.accent(color,.19,0,.7));
  for(let i=0;i<5;i++){
   const x=(i-2)*1.08;
   const bowl=this.mesh(makeLathedCup(this.THREE,[[.0,0],[.48,0],[.55,.06],[.6,.28],[.52,.34],[.45,.12],[.0,.12]],48),bowlMaterials[i],group,[x,-.08,1.05],{
    role:"sorting-bowl",kind:"bowl",bowlColor:i,bowlMaterial:bowlMaterials[i]
   });
   bowl.rotation.x=0;
   const inside=this.mesh(new this.THREE.CircleGeometry(.43,40),this.accent("#f5f0e8",.5),group,[x,.07,1.05],{role:"bowl-interior"});
   inside.rotation.x=-Math.PI/2;
  }
  const colors=["#d889a5","#8fb4ce","#9fc09b","#b8a3d0","#d7b67f"];
  const random=seededRandom(99);
  for(let i=0;i<35;i++){
   const colorIndex=i%5;
   const bead=this.sphere(group,"beads",.115+random()*.04,[rand(random,-2.35,2.35),.3+random()*.22,rand(random,-.95,.4)],{
    interactive:true,kind:"bead",index:i,colorIndex,homeX:0,homeZ:0,finishable:true
   },i%24);
   bead.material.color.set(colors[colorIndex]);
   bead.userData.homePosition=bead.position.clone();
  }
  this.addLabel(group,"Color sorting / 05",[0,-.36,1.72]);
 }
 build_paint(group){
  this.rounded(group,"paint",5.5,.28,3.5,.22,[0,-.2,0],{role:"painting-panel"});
  const canvas=this.rounded(group,"paint",4.85,.07,2.9,.08,[0,-.02,0],{interactive:true,kind:"paint-canvas",finishable:true});
  canvas.material=this.accent("#fff8e9",.32,0,.24);
  const colors=["#df8e9e","#e5bd78","#8eafaa","#8eacd0","#b49ac8","#8eaa83"];
  colors.forEach((color,i)=>{
   const x=-2.25+i*.9;
   const pot=this.mesh(new this.THREE.CylinderGeometry(.19,.16,.42,32),this.accent("#f1e8d8",.28,0,.36),group,[x,.2,1.9],{role:"paint-pot"});
   const paint=this.mesh(new this.THREE.CircleGeometry(.145,32),this.accent(color,.16,0,.8),group,[x,.415,1.9],{interactive:true,kind:"paint-pot",color,index:i});
   paint.rotation.x=-Math.PI/2;
  });
  this.current.paintColors=colors;
  this.current.paintSurface=canvas;
  this.addLabel(group,"Chromatic study / 12",[0,-.36,1.72]);
 }
 build_mosaic(group){
  this.rounded(group,"mosaic",5.65,.36,3.55,.26,[0,-.18,0],{role:"tile-board",finishable:true});
  const colors=["#d9a7aa","#b8c9a7","#a5bfd0","#c5b0d8","#dfc18e","#a8c8c0"];
  const cols=17,rows=10,spaceX=.29,spaceZ=.29;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const i=r*cols+c;
   const tile=this.mesh(makeBeveledTile(this.THREE,.25,.09,.025),this.accent("#f1eee5",.29,0,.5),group,[(c-(cols-1)/2)*spaceX,.08,(r-(rows-1)/2)*spaceZ],{
    interactive:true,kind:"mosaic-tile",index:i,placed:false,finishable:true
   },i%24);
   tile.userData.color=colors[(r*3+c*5)%colors.length];
  }
  this.addLabel(group,"Mosaic / colour study",[0,-.36,1.72]);
 }
 build_leaf(group){
  this.rounded(group,"leaf",5.5,.27,3.45,.2,[0,-.2,0],{role:"botanical-press-board"});
  const paper=this.rounded(group,"leaf",4.9,.035,2.95,.05,[0,-.02,0],{role:"archival-paper"});
  paper.material=this.accent("#f3ead7",.72,0,.02);
  const colors=["#75976c","#9bb17c","#547c70","#b1a777","#82985f"];
  for(let i=0;i<10;i++){
   const leaf=this.mesh(makeLeafGeometry(this.THREE,.65+this.random()*.3,.2+this.random()*.1),this.accent(colors[i%colors.length],.62,0,.08),group,[rand(this.random,-1.8,1.8),.03,rand(this.random,-1,.95)],{
    interactive:true,kind:"leaf",index:i,finishable:true
   });
   leaf.rotation.x=-Math.PI/2;leaf.rotation.z=this.random()*Math.PI;
   const vein=this.mesh(makeTube(this.THREE,[new this.THREE.Vector3(0,0,.01),new this.THREE.Vector3(0,.01,.35)],.006,20),this.accent("#dbe1b9",.7),group,leaf.position,{role:"leaf-vein"});
  }
  this.addLabel(group,"Herbarium / 01",[0,-.36,1.72]);
 }
 build_spinner(group){
  const center=new this.THREE.Group();center.position.set(0,.24,0);group.add(center);
  const bodyMaterial=this.material("spinner",0);
  const arms=[];
  for(let i=0;i<3;i++){
   const angle=i*Math.PI*2/3;
   const x=Math.cos(angle)*.77,z=Math.sin(angle)*.77;
   const arm=this.mesh(smoothSphere(this.THREE,.58,48,32),bodyMaterial.clone(),center,[x,0,z],{
    interactive:true,kind:"spinner-arm",index:i,finishable:true
   });
   arm.scale.set(.8,.22,.8);arms.push(arm);
   const bearing=this.mesh(new this.THREE.CylinderGeometry(.22,.22,.13,48),this.accent("#d2b57e",.2,.72,.95),center,[x,.04,z],{role:"bearing-race"});
   const inner=this.mesh(new this.THREE.CylinderGeometry(.11,.11,.15,40),this.accent("#6c7477",.15,.86,.95),center,[x,.06,z],{role:"bearing-inner"});
  }
  this.mesh(new this.THREE.CylinderGeometry(.34,.34,.2,64),this.accent("#d9d9d0",.13,.75,1),center,[0,.02,0],{
   interactive:true,kind:"spinner-center",dynamic:true
  });
  this.current.spinner=center;this.current.dynamics.push(center);
  this.addLabel(group,"Precision / bearing 608",[0,-.36,1.72]);
 }
 build_carwash(group){
  const car=new this.THREE.Group();car.position.set(0,.08,-.08);group.add(car);
  const body=this.mesh(roundedBox(this.THREE,3.65,.68,1.6,.34,8),this.material("carwash",0),car,[0,.18,0],{
   interactive:true,kind:"car-body",finishable:true,dynamic:true
  });
  body.scale.set(1,.9,1);
  const roof=this.mesh(roundedBox(this.THREE,2.1,.68,1.25,.28,8),this.accent("#c2dce0",.18,.08,.92),car,[0,.68,0],{role:"glass-roof"});
  roof.scale.set(.88,.74,.92);
  const windshield=this.mesh(roundedBox(this.THREE,1.75,.4,.035,.08,6),this.accent("#8bb2c2",.11,.08,.9),car,[0,.72,-.638],{role:"windscreen"});
  windshield.rotation.x=-.2;
  for(const x of [-1.15,1.15])for(const z of [-.86,.86]){
   const wheel=this.mesh(new this.THREE.CylinderGeometry(.36,.36,.18,48),this.accent("#252b2b",.72),car,[x,-.14,z],{role:"rubber-tyre"});
   wheel.rotation.z=Math.PI/2;
   const hub=this.mesh(new this.THREE.CylinderGeometry(.19,.19,.19,32),this.accent("#c1b58f",.17,.72,.9),car,[x,-.14,z],{role:"machined-hub"});
   hub.rotation.z=Math.PI/2;
  }
  for(const z of [-.82,.82]){
   this.mesh(new this.THREE.BoxGeometry(.48,.16,.04),this.accent("#f2e4c8",.13,0,.4),car,[-1.55,.3,z],{role:"headlight"});
   this.mesh(new this.THREE.BoxGeometry(.48,.13,.04),this.accent("#d16a69",.16,0,.4),car,[1.55,.3,z],{role:"tail-light"});
  }
  const sponge=this.mesh(roundedBox(this.THREE,.82,.28,.55,.13,6),this.material("carwash",8),group,[2.3,.4,1.2],{
   interactive:true,kind:"sponge",finishable:true,dynamic:true
  });
  sponge.rotation.z=-.2;
  this.current.car=car;this.current.sponge=sponge;this.current.dynamics.push(car);
  this.addLabel(group,"Gloss clinic / 07",[0,-.36,1.72]);
 }
 build_crystal(group){
  this.rounded(group,"crystal",5.5,.24,3.4,.2,[0,-.22,0],{role:"polishing-pad"});
  const base=this.mesh(new this.THREE.CylinderGeometry(.9,.98,.16,80),this.accent("#e9e4da",.25,.08,.9),group,[0,-.04,0],{role:"crystal-pedestal"});
  const gem=this.mesh(makeGemGeometry(this.THREE,1.1,2,13),this.material("crystal",0),group,[0,1.02,0],{
   interactive:true,kind:"crystal",finishable:true,dynamic:true
  });
  gem.scale.set(1.02,1.52,1.02);
  const facets=this.mesh(new this.THREE.IcosahedronGeometry(.75,1),this.accent("#ffffff",.08,0,1),group,[0,1.02,0],{role:"inner-refraction"});
  facets.material.transparent=true;facets.material.opacity=.12;facets.material.wireframe=true;
  const sparkle=this.accent("#ffffff",.04,0,1);
  for(let i=0;i<10;i++){
   const point=this.mesh(smoothSphere(this.THREE,.025,12,8),sparkle,group,[rand(this.random,-1.6,1.6),rand(this.random,.1,1.9),rand(this.random,-1.2,1.2)],{role:"crystal-dust"});
  }
  this.current.crystal=gem;this.current.dynamics.push(gem);
  this.addLabel(group,"Optical specimen / 09",[0,-.36,1.72]);
 }
 addInteractionMark(point,material,radius=.018){
  if(!this.current)return null;
  const mark=this.mesh(smoothSphere(this.THREE,radius,12,8),material,this.current.group,[point.x,point.y,point.z],{role:"interaction-mark"});
  this.current.paintMarks.push(mark);return mark;
 }
 setFinish(index){
  if(!this.current)return null;
  const list=finishesFor(this.current.id);
  this.current.finishIndex=(index+list.length)%list.length;
  const profile=list[this.current.finishIndex];
  for(const object of this.current.finishables){
   if(!object.parent)continue;
   const replacement=this.materialLab.create(profile);
   object.material?.dispose?.();
   object.material=replacement;
   object.userData.finishId=profile.id;
  }
  return profile;
 }
 disposeCurrent(){
  if(!this.current)return;
  this.current.group.traverse(object=>{
   if(object.geometry)object.geometry.dispose();
   if(object.material){
    if(Array.isArray(object.material))object.material.forEach(material=>material.dispose());
    else object.material.dispose();
   }
  });
  this.scene?.remove(this.current.group);
  this.current=null;
 }
}
