/**
 * POINTER INTERACTION ROUTER
 * Converts real canvas pointer coordinates into semantic actions on 3D props.
 * It supports taps, continuous strokes, object dragging, and inertial flicks.
 */
import {sculptSurface,makeTube,seededRandom} from "./geometry-lab.js";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distanceXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export class InteractionController{
 constructor(THREE,canvas,scene,camera,foundry,callbacks={}){
  this.THREE=THREE;this.canvas=canvas;this.scene=scene;this.camera=camera;
  this.foundry=foundry;this.callbacks=callbacks;
  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();
  this.horizontalPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.12);
  this.drag=null;this.stroke=[];this.downPoint=null;this.activeColor="#d98e9d";
  this.activePointer=null;this.enabled=true;this.lastActionAt=0;
  this.scratchMaterial=new THREE.MeshPhysicalMaterial({
   color:"#ffffff",roughness:.24,clearcoat:.75,clearcoatRoughness:.2
  });
  this.bind();
 }
 bind(){
  this.canvas.addEventListener("pointerdown",event=>this.pointerDown(event),{passive:false});
  this.canvas.addEventListener("pointermove",event=>this.pointerMove(event),{passive:false});
  this.canvas.addEventListener("pointerup",event=>this.pointerUp(event));
  this.canvas.addEventListener("pointercancel",event=>this.pointerUp(event));
  this.canvas.addEventListener("lostpointercapture",event=>this.pointerUp(event));
  this.canvas.addEventListener("contextmenu",event=>event.preventDefault());
 }
 setScene(scene,camera,foundry){
  this.scene=scene;this.camera=camera;this.foundry=foundry;
  this.drag=null;this.stroke=[];
 }
 normalized(event){
  const rect=this.canvas.getBoundingClientRect();
  this.pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  this.pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
 }
 raycast(event,objects){
  this.normalized(event);
  this.raycaster.setFromCamera(this.pointer,this.camera);
  return this.raycaster.intersectObjects(objects,true);
 }
 intersectGround(event){
  this.normalized(event);
  this.raycaster.setFromCamera(this.pointer,this.camera);
  const point=new this.THREE.Vector3();
  return this.raycaster.ray.intersectPlane(this.horizontalPlane,point)?point:null;
 }
 getCurrent(){return this.foundry.current}
 intersectSurface(event){
  const current=this.getCurrent();
  if(!current)return null;
  const kinds={paint:["paint-canvas"],sand:["sand"],zen:["zen-sand"],soap:["soap"],carpet:["carpet"],carwash:["car-body","sponge"],crystal:["crystal"],slime:["slime"]};
  const accepted=kinds[current.id];
  if(!accepted)return null;
  const candidates=current.interactive.filter(object=>accepted.includes(object.userData.kind));
  const hits=this.raycast(event,candidates);
  return hits.length?hits[0].point:null;
 }
 getActionTarget(event){
  const current=this.getCurrent();
  if(!current)return null;
  const hits=this.raycast(event,current.interactive);
  return hits.find(hit=>hit.object.visible&&hit.object.userData.interactive!==false)||null;
 }
 pointerDown(event){
  if(!this.enabled||!this.getCurrent())return;
  if(event.button!==0)return;
  event.preventDefault();
  this.activePointer=event.pointerId;
  this.downPoint={x:event.clientX,y:event.clientY,time:performance.now()};
  try{this.canvas.setPointerCapture(event.pointerId)}catch{}
  const hit=this.getActionTarget(event);
  if(!hit){
   const current=this.getCurrent();
   if(current.id==="paint"||current.id==="zen"||current.id==="sand"||current.id==="soap"||current.id==="carpet"){
    const ground=this.intersectGround(event);
    if(ground)this.beginSurfaceAction(ground);
   }
   return;
  }
  const object=hit.object;
  const meta=object.userData;
  this.callbacks.gestureStart?.(meta.kind,object);
  switch(meta.kind){
   case "bubble":
   case "button":
   case "key":
   case "mosaic-tile":
   case "spinner-arm":
   case "spinner-center":
    this.pressObject(object,meta.kind);
    this.beginDrag(object,event);
    break;
   case "bead":
   case "stone":
   case "leaf":
   case "rake":
   case "sponge":
    this.beginDrag(object,event);
    break;
   case "slime":
    this.beginSlime(object,hit.point);
    break;
   case "foam":
    this.popFoam(object);
    break;
   case "crystal":
    this.beginPolish(object,hit.point);
    break;
   case "paint-pot":
    this.activeColor=meta.color||this.activeColor;
    this.callbacks.palette?.(this.activeColor,meta.index);
    break;
   case "paint-canvas":
   case "sand":
   case "zen-sand":
   case "soap":
   case "carpet":
   case "car-body":
    this.beginSurfaceAction(hit.point);
    break;
   default:
    this.callbacks.action?.(this.getCurrent().id,meta.kind||"touch",object);
  }
 }
 pointerMove(event){
  if(!this.enabled||this.activePointer!==event.pointerId)return;
  event.preventDefault();
  if(this.drag){this.moveDrag(event);return;}
  const current=this.getCurrent();
  if(!current)return;
  const ground=this.intersectSurface(event)||this.intersectGround(event);
  if(!ground)return;
  if(this.stroke.length){
   const local=this.localPoint(ground);
   const previous=this.stroke[this.stroke.length-1];
   if(previous.distanceTo(local)>.065){
    this.stroke.push(local);
    this.updateStrokePreview();
    this.continueSurfaceAction(local);
   }
  }
  if(this.pressTarget&&this.pressTarget.userData.kind==="slime"){
   this.deformSlime(this.pressTarget,ground);
  }
  if(this.pressTarget&&this.pressTarget.userData.kind==="crystal"){
   this.polishCrystal(this.pressTarget,ground);
  }
 }
 pointerUp(event){
  if(this.activePointer!==null&&event.pointerId!==undefined&&this.activePointer!==event.pointerId)return;
  const current=this.getCurrent();
  if(this.drag&&current)this.finishDrag();
  if(this.stroke.length&&current)this.finishStroke();
  if(this.pressTarget){
   this.releaseObject(this.pressTarget);
   this.pressTarget=null;
  }
  this.activePointer=null;
  this.drag=null;
  this.downPoint=null;
 }
 localPoint(worldPoint){
  const point=worldPoint.clone();
  const group=this.getCurrent()?.group;
  if(group)group.worldToLocal(point);
  return point;
 }
 pressObject(object,kind){
  const current=this.getCurrent();
  if(!current)return;
  const meta=object.userData;
  if(kind==="bubble"){
   if(meta.pressed&&current.id!=="popit")return;
   meta.pressed=!meta.pressed;
   this.pressTarget=object;
   this.animatePress(object,meta.pressed?-.1:0);
   this.callbacks.action?.(current.id,kind,object);
   this.callbacks.sound?.(current.id==="keyboard"?"key":"pop",meta.index||0);
   if(current.id==="bubble"&&current.interactive.filter(item=>item.userData.kind==="bubble").every(item=>item.userData.pressed)){
    this.callbacks.complete?.(current.id);
   }
   if(current.id==="popit"&&current.interactive.filter(item=>item.userData.kind==="bubble").every(item=>item.userData.pressed)){
    current.interactive.filter(item=>item.userData.kind==="bubble").forEach(item=>{item.userData.pressed=false;this.animatePress(item,.1)});
    this.callbacks.message?.("A fresh side, ready for another round.");
   }
  }else if(kind==="button"||kind==="key"){
   this.pressTarget=object;
   this.animatePress(object,-.13);
   this.callbacks.action?.(current.id,kind,object);
   this.callbacks.sound?.(kind==="key"?"key":"press",meta.index||0);
  }else if(kind==="mosaic-tile"){
   if(meta.placed)return;
   meta.placed=true;
   object.material.color.set(meta.color);
   object.position.y+=.08;
   this.animatePress(object,.08);
   this.callbacks.action?.(current.id,kind,object);
   this.callbacks.sound?.("press",meta.index||0);
  }else if(kind==="spinner-arm"||kind==="spinner-center"){
   if(current.spinner){
    current.spinner.rotation.y+=.55;
    current.spinner.rotation.z+=.08;
    this.callbacks.action?.(current.id,"spin",object);
    this.callbacks.sound?.("soft",meta.index||0);
   }
  }
 }
 animatePress(object,delta){
  object.userData.animation={kind:"press",from:object.position.y,to:object.position.y+delta,elapsed:0,duration:.12,returnToHome:true};
  this.pressTarget=object;
 }
 releaseObject(object){
  const animation=object.userData.animation;
  if(animation&&animation.kind==="press"){
   animation.from=object.position.y;animation.to=(object.userData.kind==="bubble"&&object.userData.pressed)?(object.userData.homeY??object.position.y)-.1:(object.userData.homeY??object.position.y);
   animation.elapsed=0;animation.duration=.22;
  }
 }
 beginDrag(object,event){
  const ground=this.intersectGround(event);
  if(!ground)return;
  const local=this.localPoint(ground);
  const current=this.getCurrent();
  const meta=object.userData;
  this.drag={
   object,
   kind:meta.kind,
   offset:object.position.clone().sub(local),
   home:object.position.clone(),
   startingWorld:object.getWorldPosition(new this.THREE.Vector3()),
   moved:false,
   startTime:performance.now(),
   lastPoint:local.clone()
  };
  if(meta.kind==="sponge"||meta.kind==="rake")this.beginSurfaceAction(ground);
  this.callbacks.sound?.("soft",meta.index||0);
 }
 moveDrag(event){
  if(!this.drag)return;
  const ground=this.intersectGround(event);
  if(!ground)return;
  const local=this.localPoint(ground);
  const drag=this.drag;
  const point=local.add(drag.offset);
  drag.object.position.lerp(point,.72);
  drag.moved=true;
  drag.lastPoint.copy(point);
  const current=this.getCurrent();
  if(drag.kind==="sponge"){
   this.cleanCar(point);
  }else if(drag.kind==="rake"){
   this.continueSurfaceAction(point);
  }else if(drag.kind==="spinner-arm"||drag.kind==="spinner-center"){
   const delta=point.x-drag.lastPoint.x;
   const current=this.getCurrent();
   if(current?.spinner)current.spinner.rotation.y+=delta*1.7;
   drag.lastPoint.copy(point);
  }
  this.callbacks.drag?.(current?.id,drag.kind,drag.object,point);
 }
 finishDrag(){
  const drag=this.drag;
  const current=this.getCurrent();
  if(!drag||!current)return;
  if(drag.kind==="bead"){
   const bowl=this.findBowl(drag.object);
   if(bowl){
    drag.object.visible=false;
    bowl.userData.count=(bowl.userData.count||0)+1;
    bowl.scale.y=1.04;
    this.callbacks.action?.(current.id,"bead-sorted",drag.object);
    this.callbacks.sound?.("sparkle",bowl.userData.bowlColor||0);
    const remaining=current.interactive.filter(item=>item.userData.kind==="bead"&&item.visible);
    if(!remaining.length)this.callbacks.complete?.(current.id);
   }else{
    drag.object.position.copy(drag.home);
    this.callbacks.sound?.("soft",0);
   }
  }else if(drag.kind==="stone"){
   this.callbacks.action?.(current.id,"stone-moved",drag.object);
   this.callbacks.sound?.("soft",1);
  }else if(drag.kind==="leaf"){
   this.callbacks.action?.(current.id,"leaf-arranged",drag.object);
   this.callbacks.sound?.("soft",2);
  }else if(drag.kind==="sponge"){
   this.callbacks.sound?.("brush",4);
  }else if(drag.kind==="rake"){
   this.callbacks.sound?.("brush",0);
  }
 }
 findBowl(bead){
  const current=this.getCurrent();
  const bowls=[];
  current.group.traverse(object=>{if(object.userData.role==="sorting-bowl")bowls.push(object)});
  const beadWorld=bead.getWorldPosition(new this.THREE.Vector3());
  const color=bead.userData.colorIndex;
  return bowls.find(bowl=>{
   const center=bowl.getWorldPosition(new this.THREE.Vector3());
   return bowl.userData.bowlColor===color&&Math.hypot(center.x-beadWorld.x,center.z-beadWorld.z)<.76;
  })||null;
 }
 beginSurfaceAction(worldPoint){
  const current=this.getCurrent();
  if(!current)return;
  const local=this.localPoint(worldPoint);
  this.stroke=[local.clone()];
  this.strokeKind=current.id;
  this.callbacks.gestureStart?.(current.id,null);
 }
 continueSurfaceAction(localPoint){
  const current=this.getCurrent();
  if(!current)return;
  const kind=current.id;
  if(kind==="sand"||kind==="zen"){
   const surface=current.interactive.find(object=>object.userData.kind==="sand"||object.userData.kind==="zen-sand");
   if(surface&&surface.geometry.attributes.position){
    const geometry=surface.geometry;
    sculptSurface(geometry,localPoint.x,localPoint.z,.3,kind==="zen"?.055:.085);
   }
  }else if(kind==="carwash"||kind==="crystal"){
   current.progress=Math.min(1,current.progress+.006);
   if(kind==="carwash"&&current.car){
    current.car.userData.cleanliness=current.progress;
    current.car.traverse(object=>{
     if(object.material&&object.userData.role==="car-dust")object.visible=current.progress<.3;
    });
   }
  }else if(kind==="soap"){
   if(this.stroke.length%8===0)this.spawnSoapFlake(localPoint);
  }else if(kind==="paint"){
   if(this.stroke.length%3===0)this.addPaintMark(localPoint);
  }else if(kind==="zen"){
   if(this.stroke.length%4===0)this.addRakeGroove(localPoint);
  }
  if(this.stroke.length%12===0){
   this.callbacks.action?.(kind,"stroke",null);
   this.callbacks.sound?.(kind==="soap"?"slice":"brush",this.stroke.length);
  }
 }
 finishStroke(){
  const current=this.getCurrent();
  if(!current)return;
  const points=this.stroke;
  if(points.length>1&&["paint","zen","sand","soap","carpet"].includes(current.id)){
   this.addStrokeMesh(points,current.id);
   this.callbacks.action?.(current.id,"stroke-complete",null);
  }
  this.stroke=[];
 }
 updateStrokePreview(){
  // Deliberately small and local: the final stroke gets a tapered tube mesh.
  if(!this.stroke.length)return;
 }
 addStrokeMesh(points,gameId){
  const current=this.getCurrent();
  if(!current||points.length<2)return;
  const material=this.strokeMaterial(gameId);
  const geometry=makeTube(this.THREE,points,.018,Math.max(16,points.length*3));
  const mesh=new this.THREE.Mesh(geometry,material);
  mesh.position.y=.035;
  mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.role="user-stroke";
  current.group.add(mesh);current.paintMarks.push(mesh);
 }
 strokeMaterial(gameId){
  const colors={paint:this.activeColor,zen:"#a7865c",sand:"#ab895f",soap:"#fff8f6",carpet:"#f1e0ed"};
  return new this.THREE.MeshPhysicalMaterial({
   color:colors[gameId]||"#c8c0b0",
   roughness:gameId==="paint"?.2:.72,
   clearcoat:gameId==="paint"?.82:.04,
   metalness:0
  });
 }
 addPaintMark(point){
  const current=this.getCurrent();
  const material=this.strokeMaterial("paint");
  const geometry=new this.THREE.SphereGeometry(.055,14,10);
  geometry.scale(1,.18,1);
  const mark=new this.THREE.Mesh(geometry,material);
  mark.position.copy(point);mark.position.y=.05;
  current.group.add(mark);current.paintMarks.push(mark);
 }
 addRakeGroove(point){
  const current=this.getCurrent();
  const material=this.accentForStroke("#a17d55");
  const mark=new this.THREE.Mesh(new this.THREE.BoxGeometry(.09,.012,.32),material);
  mark.position.copy(point);mark.position.y=.04;
  mark.rotation.y=(this.stroke.length*.24)%Math.PI;
  current.group.add(mark);current.paintMarks.push(mark);
 }
 accentForStroke(color){
  return new this.THREE.MeshStandardMaterial({color,roughness:.86});
 }
 spawnSoapFlake(point){
  const current=this.getCurrent();
  const mesh=new this.THREE.Mesh(new this.THREE.TetrahedronGeometry(.065,0),this.accentForStroke("#f5dce3"));
  mesh.position.copy(point);mesh.position.y=.15+Math.random()*.18;
  mesh.rotation.set(Math.random(),Math.random(),Math.random());
  current.group.add(mesh);current.paintMarks.push(mesh);
 }
 popFoam(object){
  object.scale.multiplyScalar(.7);
  object.userData.popped=true;
  this.callbacks.action?.(this.getCurrent().id,"foam-pop",object);
  this.callbacks.sound?.("soft",object.userData.index||0);
 }
 beginSlime(object,point){
  this.pressTarget=object;
  this.slimeTarget=point.clone();
  object.userData.squish=true;
  this.callbacks.action?.(this.getCurrent().id,"squish",object);
  this.callbacks.sound?.("soft",0);
 }
 deformSlime(object,point){
  if(!object||!point)return;
  const local=this.localPoint(point);
  object.position.x=clamp(local.x*.15,-.28,.28);
  object.position.z=clamp(local.z*.15,-.28,.28);
  const pulse=.88+Math.sin(performance.now()*.01)*.025;
  object.scale.set(1.05,pulse,.97);
 }
 beginPolish(object,point){
  this.pressTarget=object;
  this.polishCrystal(object,point);
  this.callbacks.action?.(this.getCurrent().id,"polish",object);
  this.callbacks.sound?.("sparkle",2);
 }
 polishCrystal(object,point){
  const current=this.getCurrent();
  current.progress=Math.min(1,current.progress+.035);
  object.material.roughness=Math.max(.025,object.material.roughness-.003);
  object.material.needsUpdate=true;
  if(current.progress>=1)this.callbacks.complete?.(current.id);
 }
 cleanCar(point){
  const current=this.getCurrent();
  current.progress=Math.min(1,current.progress+.003);
  if(current.sponge)current.sponge.rotation.z=Math.sin(performance.now()*.02)*.12;
  if(current.car)current.car.rotation.y=Math.sin(performance.now()*.003)*.012;
  if(current.progress>=1)this.callbacks.complete?.(current.id);
 }
 tick(delta){
  const current=this.getCurrent();
  if(!current)return;
  current.group.traverse(object=>{
   const animation=object.userData.animation;
   if(animation){
    animation.elapsed+=delta;
    const t=clamp(animation.elapsed/animation.duration,0,1);
    const eased=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    object.position.y=animation.from+(animation.to-animation.from)*eased;
    if(t>=1)object.userData.animation=null;
   }
   if(object.userData.kind==="foam"&&!object.userData.popped){
    object.rotation.y+=delta*.08;
   }
  });
  if(current.spinner&&!this.drag){
   const spin=current.spinner;
   spin.rotation.y+=current.spinnerVelocity||.004;
   current.spinnerVelocity=(current.spinnerVelocity||.004)*.992;
  }
 }
 destroy(){
  this.enabled=false;
  this.drag=null;this.stroke=[];
  this.scratchMaterial.dispose();
  this.canvas.removeEventListener("contextmenu",this.preventContext);
 }
}
