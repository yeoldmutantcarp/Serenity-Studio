/**
 * REALISM ENGINE
 * Three.js rendering, physically based lighting, camera, toy lifecycle and
 * progressive-quality controls. The legacy canvas engine remains as fallback.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";
import {LightingRig} from "./lighting-rig.js";
import {MaterialLab} from "./material-lab.js";
import {ToyFoundry} from "./toy-foundry.js";
import {InteractionController} from "./interaction-controller.js";
import {finishesFor} from "./finish-library.js";

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export class GameEngine{
 constructor(canvas,callbacks={}){
  this.canvas=canvas;
  this.callbacks=callbacks;
  this.width=1;this.height=1;this.dpr=1;
  this.raf=0;this.lastTime=0;this.elapsed=0;
  this.motion=false;this.quality="ultra";
  this.finishIndex=0;this.currentId=null;
  this.cameraTarget=new THREE.Vector3(0,.05,0);
  this.cameraRadius=8.5;this.cameraTheta=0;this.cameraPhi=.92;
  this.orbit=null;this.disposed=false;
  this.scene=new THREE.Scene();
  this.camera=new THREE.PerspectiveCamera(30,1,.08,100);
  this.camera.position.set(0,5.4,8.3);
  this.camera.lookAt(this.cameraTarget);
  this.renderer=new THREE.WebGLRenderer({
   canvas,
   antialias:true,
   alpha:false,
   powerPreference:"high-performance",
   depth:true,
   stencil:false,
   preserveDrawingBuffer:false
  });
  this.configureRenderer();
  this.materialLab=new MaterialLab(THREE,this.renderer);
  this.lighting=new LightingRig(THREE,this.renderer,this.scene);
  this.foundry=new ToyFoundry(THREE,this.materialLab);
  this.interaction=new InteractionController(THREE,canvas,this.scene,this.camera,this.foundry,{
   action:(id,kind,object)=>this.onAction(id,kind,object),
   sound:(kind,index)=>this.callbacks.sound?.(kind,index),
   complete:id=>this.callbacks.complete?.(id),
   message:text=>this.callbacks.message?.(text),
   palette:(color,index)=>this.callbacks.palette?.(color,index),
   drag:(id,kind,object,point)=>this.callbacks.drag?.(id,kind,object,point)
  });
  this.resizeObserver=new ResizeObserver(()=>this.resize());
  this.resizeObserver.observe(canvas.parentElement);
  this.bindCamera();
  this.resize();
 }
 configureRenderer(){
  const renderer=this.renderer;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.16;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
  renderer.setClearColor("#dedbd1",1);
  renderer.info.autoReset=true;
  renderer.domElement.style.display="block";
  renderer.domElement.style.width="100%";
  renderer.domElement.style.height="100%";
  renderer.domElement.style.touchAction="none";
  renderer.domElement.style.cursor="grab";
  renderer.domElement.classList.add("realism-canvas");
 }
 bindCamera(){
  this.canvas.addEventListener("pointerdown",event=>{
   if(event.button===2||event.shiftKey){
    this.orbit={pointerId:event.pointerId,x:event.clientX,y:event.clientY};
    this.canvas.style.cursor="grabbing";
    try{this.canvas.setPointerCapture(event.pointerId)}catch{}
   }
  });
  this.canvas.addEventListener("pointermove",event=>{
   if(!this.orbit||this.orbit.pointerId!==event.pointerId)return;
   const dx=event.clientX-this.orbit.x,dy=event.clientY-this.orbit.y;
   this.orbit.x=event.clientX;this.orbit.y=event.clientY;
   this.cameraTheta-=dx*.006;
   this.cameraPhi=clamp(this.cameraPhi+dy*.004,.48,1.38);
   this.updateCamera();
  });
  const stop=event=>{
   if(this.orbit&&event.pointerId===this.orbit.pointerId){
    this.orbit=null;this.canvas.style.cursor="grab";
   }
  };
  this.canvas.addEventListener("pointerup",stop);
  this.canvas.addEventListener("pointercancel",stop);
  this.canvas.addEventListener("wheel",event=>{
   event.preventDefault();
   this.cameraRadius=clamp(this.cameraRadius+event.deltaY*.006,5.3,12.5);
   this.updateCamera();
  },{passive:false});
  this.canvas.addEventListener("contextmenu",event=>event.preventDefault());
 }
 updateCamera(){
  const sinPhi=Math.sin(this.cameraPhi);
  const x=this.cameraTarget.x+Math.sin(this.cameraTheta)*this.cameraRadius*sinPhi;
  const y=this.cameraTarget.y+Math.cos(this.cameraPhi)*this.cameraRadius;
  const z=this.cameraTarget.z+Math.cos(this.cameraTheta)*this.cameraRadius*sinPhi;
  this.camera.position.set(x,y,z);
  this.camera.lookAt(this.cameraTarget);
 }
 resize(){
  if(this.disposed)return;
  const rect=this.canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  this.width=rect.width;this.height=rect.height;
  this.dpr=Math.min(window.devicePixelRatio||1,this.quality==="ultra"?1.8:this.quality==="high"?1.45:1.1);
  this.renderer.setPixelRatio(this.dpr);
  this.renderer.setSize(this.width,this.height,false);
  this.camera.aspect=this.width/this.height;
  this.camera.updateProjectionMatrix();
  this.renderer.render(this.scene,this.camera);
 }
 start(id){
  if(this.disposed)return;
  this.stop();
  this.currentId=id;
  this.finishIndex=0;
  this.foundry.disposeCurrent();
  const current=this.foundry.build(id,this.scene,this.finishIndex);
  this.interaction.setScene(this.scene,this.camera,this.foundry);
  this.cameraTarget.set(0,.08,0);
  this.cameraTheta=0;
  this.cameraPhi=.92;
  this.cameraRadius=this.cameraDistanceFor(id);
  this.updateCamera();
  if(this.lighting.contactShadow){
   this.lighting.contactShadow.position.x=0;
   this.lighting.contactShadow.position.z=.05;
  }
  this.callbacks.sceneReady?.(id,current);
  this.lastTime=performance.now();
  this.raf=requestAnimationFrame(time=>this.loop(time));
 }
 cameraDistanceFor(id){
  if(id==="bubble")return 7.35;
  if(id==="slime")return 6.7;
  if(id==="zen")return 7.65;
  if(id==="soap")return 6.75;
  if(id==="crystal")return 6.2;
  if(id==="keyboard"||id==="mosaic")return 9.6;
  if(id==="carwash"||id==="beads"||id==="popit")return 9.1;
  return 8.1;
 }
 reset(){
  if(this.currentId)this.start(this.currentId);
 }
 resume(){
  if(!this.disposed&&!this.raf&&this.currentId){
   this.lastTime=performance.now();
   this.raf=requestAnimationFrame(time=>this.loop(time));
  }
 }
 stop(){
  if(this.raf)cancelAnimationFrame(this.raf);
  this.raf=0;
 }
 loop(time){
  if(this.disposed||!this.currentId)return;
  const dt=Math.min(.05,Math.max(0,(time-this.lastTime)/1000));
  this.lastTime=time;this.elapsed+=dt;
  this.interaction.tick(dt);
  this.animateScene(dt);
  this.renderer.render(this.scene,this.camera);
  this.raf=requestAnimationFrame(t=>this.loop(t));
 }
 animateScene(dt){
  const current=this.foundry.current;
  if(!current)return;
  current.dynamics.forEach(object=>{
   if(object.userData.kind==="slime"){
    const pulse=1+Math.sin(this.elapsed*1.25)*.012;
    object.scale.y+=(pulse-object.scale.y)*Math.min(1,dt*2.2);
   }
   if(object.userData.role==="velvet-fibers"){
    object.rotation.y=Math.sin(this.elapsed*.19)*.003;
   }
  });
  if(current.id==="crystal"&&current.crystal&&!this.motion){
   current.crystal.rotation.y+=dt*.08;
   current.crystal.rotation.x=Math.sin(this.elapsed*.35)*.025;
  }
  if(current.id==="foam"&&!this.motion){
   current.interactive.forEach((bubble,index)=>{
    if(bubble.userData.popped)return;
    const phase=this.elapsed*.8+index*.34;
    bubble.position.y+=Math.sin(phase)*.0007;
   });
  }
 }
 onAction(id,kind,object){
  const profile=object?.material?.userData?.parameters;
  this.callbacks.action?.(id,1,kind,{
   objectKind:kind,
   index:object?.userData?.index??null,
   material:profile?.label??null,
   progress:this.foundry.current?.progress??0
  });
 }
 cycleFinish(){
  const current=this.foundry.current;
  if(!current)return null;
  const list=finishesFor(current.id);
  this.finishIndex=(this.finishIndex+1)%list.length;
  const profile=this.foundry.setFinish(this.finishIndex);
  this.callbacks.finish?.(profile,this.finishIndex,list.length);
  return profile;
 }
 setFinish(index){
  const current=this.foundry.current;
  if(!current)return null;
  const list=finishesFor(current.id);
  this.finishIndex=((index%list.length)+list.length)%list.length;
  const profile=this.foundry.setFinish(this.finishIndex);
  this.callbacks.finish?.(profile,this.finishIndex,list.length);
  return profile;
 }
 setQuality(level){
  this.quality=level;
  this.resize();
  this.renderer.shadowMap.enabled=level!=="performance";
  this.renderer.shadowMap.type=level==="ultra"?THREE.PCFSoftShadowMap:THREE.BasicShadowMap;
  this.renderer.toneMappingExposure=level==="ultra"?1.22:level==="high"?1.16:1.08;
  this.callbacks.quality?.(level);
 }
 cycleQuality(){
  const levels=["ultra","high","performance"];
  const next=levels[(levels.indexOf(this.quality)+1)%levels.length];
  this.setQuality(next);
  return next;
 }
 inspect(){
  const current=this.foundry.current;
  return {
   gameId:current?.id,
   renderer:"Three.js WebGLRenderer",
   quality:this.quality,
   finishIndex:this.finishIndex,
   interactiveObjects:current?.interactive.length||0,
   dynamics:current?.dynamics.length||0,
   drawCalls:this.renderer.info.render.calls,
   triangles:this.renderer.info.render.triangles,
   geometries:this.renderer.info.memory.geometries,
   textures:this.renderer.info.memory.textures
  };
 }
 destroy(){
  this.disposed=true;
  this.stop();
  this.resizeObserver?.disconnect();
  this.interaction?.destroy();
  this.foundry?.disposeCurrent();
  this.materialLab?.dispose();
  this.lighting?.dispose();
  this.renderer?.dispose();
 }
}
