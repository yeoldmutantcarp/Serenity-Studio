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
  scene.background=new T.Color("#dedbd1");
  scene.fog=new T.Fog("#dedbd1",13,28);
  const pmrem=new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room=new RoomEnvironment();
  const target=pmrem.fromScene(room,.04);
  this.environment=target.texture;
  this.environmentGenerator=pmrem;
  scene.environment=this.environment;
  scene.environmentIntensity=1.05;
  // RoomEnvironment owns no GPU textures; the generated PMREM is disposed with this rig.

  const hemi=new T.HemisphereLight("#fff7ec","#7c766c",1.45);
  scene.add(hemi);this.lights.push(hemi);

  const key=new T.DirectionalLight("#fff2dc",3.2);
  key.position.set(-4.8,8.5,5.5);key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.camera.left=-7;key.shadow.camera.right=7;
  key.shadow.camera.top=7;key.shadow.camera.bottom=-7;
  key.shadow.camera.near=.1;key.shadow.camera.far=24;
  key.shadow.bias=-.00018;key.shadow.normalBias=.028;
  key.shadow.radius=4;
  scene.add(key);this.lights.push(key);

  const fill=new T.DirectionalLight("#d9e9ff",1.7);
  fill.position.set(5.5,4,-5);
  scene.add(fill);this.lights.push(fill);

  const rim=new T.SpotLight("#fffaf0",170,24,Math.PI/5,.55,1.2);
  rim.position.set(1,7,-6);rim.target.position.set(0,0,0);
  scene.add(rim,rim.target);this.lights.push(rim);

  const side=new T.SpotLight("#f0c9b8",75,18,Math.PI/4,.7,1.3);
  side.position.set(-6,3.2,-1);side.target.position.set(0,.2,0);
  scene.add(side,side.target);this.lights.push(side);

  this.addFloor();
  this.addBackdrop();
  this.addLightCards();
 }
 addFloor(){
  const T=this.THREE;
  const floor=new T.Mesh(
   new T.PlaneGeometry(200,200),
   new T.MeshStandardMaterial({color:"#bdb9ae",roughness:.82,metalness:.01})
  );
  floor.rotation.x=-Math.PI/2;floor.position.y=-.74;floor.receiveShadow=true;floor.name="studio-floor";
  this.scene.add(floor);
  const contact=new T.Mesh(
   new T.CircleGeometry(2.7,64),
   new T.MeshBasicMaterial({color:"#57534d",transparent:true,opacity:.085,depthWrite:false})
  );
  contact.rotation.x=-Math.PI/2;contact.position.y=-.725;contact.scale.set(1.4,1,.65);contact.name="soft-contact-shadow";
  this.scene.add(contact);
  this.contactShadow=contact;
 }
 addBackdrop(){
  const T=this.THREE;
  const wall=new T.Mesh(
   new T.PlaneGeometry(200,30),
   new T.MeshStandardMaterial({color:"#d9d5ca",roughness:.93})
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
