/**
 * STUDIO LIGHTING
 * A soft product-photography rig: warm key, cool fill, edge lights, floor and
 * a procedural studio environment. Its intent is tactile clarity, not glare.
 */
import {RoomEnvironment} from "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/environments/RoomEnvironment.js";

export class LightingRig{
 constructor(THREE,renderer,scene){
  this.THREE=THREE;this.renderer=renderer;this.scene=scene;this.environment=null;this.environmentGenerator=null;this.lights=[];
  this.build();
 }
 build(){
  const T=this.THREE,scene=this.scene,renderer=this.renderer;
  scene.background=new T.Color("#d5d0c6");
  scene.fog=new T.Fog("#d5d0c6",15,31);
  const pmrem=new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room=new RoomEnvironment();
  const target=pmrem.fromScene(room,.04);
  this.environment=target.texture;
  this.environmentGenerator=pmrem;
  scene.environment=this.environment;
  scene.environmentIntensity=1.22;
  // RoomEnvironment owns no GPU textures; the generated PMREM is disposed with this rig.

  const hemi=new T.HemisphereLight("#fff8eb","#71685e",1.18);
  scene.add(hemi);this.lights.push(hemi);

  const key=new T.DirectionalLight("#fff0d8",4.15);
  key.position.set(-4.8,8.5,5.5);key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.camera.left=-7;key.shadow.camera.right=7;
  key.shadow.camera.top=7;key.shadow.camera.bottom=-7;
  key.shadow.camera.near=.1;key.shadow.camera.far=24;
  key.shadow.bias=-.00018;key.shadow.normalBias=.028;
  key.shadow.radius=4;
  scene.add(key);this.lights.push(key);

  const fill=new T.DirectionalLight("#d9e9ff",1.35);
  fill.position.set(5.5,4,-5);
  scene.add(fill);this.lights.push(fill);

  const rim=new T.SpotLight("#fffaf0",215,26,Math.PI/5,.52,1.15);
  rim.position.set(1,7,-6);rim.target.position.set(0,0,0);
  scene.add(rim,rim.target);this.lights.push(rim);

  const side=new T.SpotLight("#f0c9b8",105,20,Math.PI/4,.68,1.25);
  side.position.set(-6,3.2,-1);side.target.position.set(0,.2,0);
  scene.add(side,side.target);this.lights.push(side);

  this.addFloor();
  this.addBackdrop();
  this.addLightCards();
 }
 addFloor(){
  const T=this.THREE;
  const textureCanvas=document.createElement("canvas");
  textureCanvas.width=512;textureCanvas.height=512;
  const context=textureCanvas.getContext("2d");
  const gradient=context.createLinearGradient(0,0,512,512);
  gradient.addColorStop(0,"#d9d5cb");
  gradient.addColorStop(.48,"#c9c5ba");
  gradient.addColorStop(1,"#ded9cf");
  context.fillStyle=gradient;context.fillRect(0,0,512,512);
  let seed=93;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  context.globalAlpha=.13;
  for(let i=0;i<4200;i++){
   const x=random()*512,y=random()*512;
   const radius=.2+random()*1.6;
   context.fillStyle=random()>.5?"#ffffff":"#655f53";
   context.beginPath();context.arc(x,y,radius,0,Math.PI*2);context.fill();
  }
  context.globalAlpha=.06;
  context.strokeStyle="#ffffff";context.lineWidth=1;
  for(let i=0;i<25;i++){
   const y=random()*512;
   context.beginPath();context.moveTo(0,y);context.bezierCurveTo(130,y-5,340,y+7,512,y-2);context.stroke();
  }
  context.globalAlpha=1;
  const surfaceTexture=new T.CanvasTexture(textureCanvas);
  surfaceTexture.colorSpace=T.SRGBColorSpace;
  surfaceTexture.wrapS=T.RepeatWrapping;surfaceTexture.wrapT=T.RepeatWrapping;
  surfaceTexture.repeat.set(6,6);
  const floorMaterial=new T.MeshPhysicalMaterial({color:"#ffffff",map:surfaceTexture,roughness:.55,metalness:.012,clearcoat:.16,clearcoatRoughness:.55});
  const floor=new T.Mesh(new T.PlaneGeometry(200,200),floorMaterial);
  floor.rotation.x=-Math.PI/2;floor.position.y=-.74;floor.receiveShadow=true;floor.name="studio-floor";
  this.scene.add(floor);

  const shadowCanvas=document.createElement("canvas");
  shadowCanvas.width=256;shadowCanvas.height=256;
  const shadowContext=shadowCanvas.getContext("2d");
  const shadowGradient=shadowContext.createRadialGradient(128,128,4,128,128,126);
  shadowGradient.addColorStop(0,"rgba(34,36,31,0.34)");
  shadowGradient.addColorStop(.3,"rgba(39,42,35,0.22)");
  shadowGradient.addColorStop(.62,"rgba(49,51,44,0.075)");
  shadowGradient.addColorStop(1,"rgba(49,51,44,0)");
  shadowContext.fillStyle=shadowGradient;
  shadowContext.fillRect(0,0,256,256);
  const shadowTexture=new T.CanvasTexture(shadowCanvas);
  const contact=new T.Mesh(
   new T.PlaneGeometry(5.8,4.4),
   new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,toneMapped:false})
  );
  contact.rotation.x=-Math.PI/2;contact.position.y=-.725;contact.scale.set(1,1,.9);
  contact.name="soft-contact-shadow";
  this.scene.add(contact);
  this.contactShadow=contact;
 }
 addBackdrop(){
  const T=this.THREE;
  const wall=new T.Mesh(
   new T.PlaneGeometry(200,30),
   new T.MeshStandardMaterial({color:"#d0cbc1",roughness:.86})
  );
  wall.position.set(0,7,-11);wall.receiveShadow=true;wall.name="studio-backdrop";
  this.scene.add(wall);
  const arch=new T.Mesh(
   new T.TorusGeometry(6,.018,6,160,Math.PI),
   new T.MeshBasicMaterial({color:"#c3bfb4",transparent:true,opacity:.48})
  );
  arch.position.set(0,1.4,-8.8);arch.rotation.z=Math.PI;
  this.scene.add(arch);
 }
 addLightCards(){
  const T=this.THREE;
  const makeCard=(x,y,z,w,h,rotation,color,intensity)=>{
   const material=new T.MeshBasicMaterial({color,transparent:true,opacity:.65});
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
   mesh.position.set(x,y,z);mesh.rotation.y=rotation;mesh.name="studio-softbox";
   this.scene.add(mesh);return mesh;
  };
  this.lightCards=[
   makeCard(-5,4,-2,2.6,5,-.2,"#fff4e4",.7),
   makeCard(5.8,4,-1,2.2,4,.3,"#dce8f4",.55)
  ];
 }
 setEnvironmentIntensity(value){
  this.scene.environmentIntensity=value;
 }
 dispose(){
  this.lights.forEach(light=>{
   this.scene.remove(light);
   if(light.shadow?.map)light.shadow.map.dispose();
  });
  this.environmentGenerator?.dispose();
  this.environment?.dispose();
 }
}
