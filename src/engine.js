import {getGame} from './catalog.js';
const COLORS={
 bubble:['#9ccfbd','#b9d8d0','#d2e5d8','#e6d6c6','#a8bfd0'],
 popit:['#e69fa8','#e8c18d','#d5d99d','#9fcdb4','#a9c5da','#c2b4d6'],
 beads:['#d88ca5','#91b6ce','#9fbe9e','#b8a7d4','#e1bf84']
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>Math.random()*(b-a)+a;
const choose=a=>a[Math.floor(Math.random()*a.length)];
const rounded=(ctx,x,y,w,h,r,fill,stroke)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}};
export class GameEngine{
 constructor(canvas,callbacks={}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.callbacks=callbacks;this.state=null;this.width=0;this.height=0;this.dpr=1;this.raf=0;this.last=0;this.particles=[];this.pointer={x:0,y:0,down:false};this.motion=false;
  this.bind();this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);this.resize();
 }
 bind(){
  this.canvas.addEventListener('pointerdown',e=>this.down(e));
  this.canvas.addEventListener('pointermove',e=>this.move(e));
  this.canvas.addEventListener('pointerup',()=>this.up());
  this.canvas.addEventListener('pointercancel',()=>this.up());
  this.canvas.addEventListener('lostpointercapture',()=>this.up());
 }
 resize(){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  this.width=r.width;this.height=r.height;this.dpr=Math.min(2,window.devicePixelRatio||1);
  this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);
  this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);if(this.state)this.render();
 }
 start(id){
  this.stop();this.particles=[];this.pointer.down=false;
  this.state={id,gamePalette:getGame(id)?.palette,completed:false,actions:0,items:[],lines:[],dots:[],foam:[],color:0,brush:COLORS.beads[0],flip:0,velocity:0,angle:0,shine:0,strokes:0,dragItem:null,activeLine:null,dragging:false};
  this.initialize();this.render();this.last=performance.now();this.raf=requestAnimationFrame(t=>this.loop(t));
 }
 stop(){cancelAnimationFrame(this.raf);this.raf=0;this.pointer.down=false}
 resume(){if(this.state&&!this.raf){this.last=performance.now();this.raf=requestAnimationFrame(t=>this.loop(t))}}
 reset(){if(this.state)this.start(this.state.id)}
 initialize(){
  const s=this.state,w=this.width,h=this.height;
  if(['bubble','popit','buttons'].includes(s.id)){
   const cols=s.id==='bubble'?9:7,rows=6,gap=Math.min((w-90)/(cols-1),(h-105)/(rows-1));
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)s.items.push({x:(w-gap*(cols-1))/2+c*gap,y:(h-gap*(rows-1))/2+r*gap,r:gap*(s.id==='bubble'?.33:.31),color:choose(COLORS[s.id==='popit'?'popit':'bubble']),done:false});
   s.total=s.items.length;
  }else if(s.id==='keyboard'){
   const cols=14,rows=3,gap=(w-60)/cols,notes=[262,294,330,349,392,440,494];
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)s.items.push({x:30+c*gap,y:h*.22+r*h*.18,w:gap-4,h:h*.16,done:false,label:['C','D','E','F','G','A','B'][c%7],tone:notes[(c+r*2)%7]});
   s.total=s.items.length;
  }else if(s.id==='beads'){
   s.bowls=COLORS.beads.map((color,i)=>({x:w*(.12+i*.19),y:h*.8,r:Math.min(34,w*.045),color,count:0}));
   for(let i=0;i<25;i++)s.items.push({x:rand(w*.12,w*.88),y:rand(h*.2,h*.6),r:rand(9,14),color:COLORS.beads[Math.floor(i/5)],done:false});
   s.total=s.items.length;
  }else if(s.id==='mosaic'){
   s.cols=18;s.rows=10;s.cell=Math.min((w-100)/s.cols,(h-105)/s.rows);
   for(let r=0;r<s.rows;r++)for(let c=0;c<s.cols;c++)s.items.push({x:(w-s.cols*s.cell)/2+c*s.cell,y:(h-s.rows*s.cell)/2+r*s.cell,w:s.cell-2,h:s.cell-2,color:'#e4e4d5',done:false});
   s.total=s.items.length;s.brush=COLORS.popit[0];
  }else if(s.id==='zen'){
   for(let i=0;i<8;i++)s.items.push({x:rand(80,w-80),y:rand(90,h-90),r:rand(14,25),color:['#6c8170','#a5aa90','#8a9c88'][i%3]});
  }else if(s.id==='leaf'){
   for(let i=0;i<7;i++)s.items.push({x:rand(w*.2,w*.8),y:rand(h*.2,h*.8),a:rand(-1,1),color:['#7d9b75','#a5bb8a','#648d78'][i%3]});
  }else if(s.id==='foam'){
   for(let i=0;i<18;i++)s.foam.push({x:rand(80,w-80),y:rand(100,h-80),r:rand(17,36)});
  }else if(s.id==='spinner'){s.cx=w/2;s.cy=h/2;s.lastAngle=0}
  else if(s.id==='slime'){s.stretch={x:w/2,y:h*.55}}
 }
 coords(e){const r=this.canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 down(e){if(!this.state)return;e.preventDefault();const p=this.coords(e);this.pointer={...p,down:true};try{this.canvas.setPointerCapture(e.pointerId)}catch{}this.interact(p,true);this.render()}
 move(e){if(!this.pointer.down||!this.state)return;const p=this.coords(e);this.pointer={...p,down:true};this.interact(p,false);this.render()}
 up(){if(!this.state)return;this.pointer.down=false;this.state.dragItem=null;this.state.activeLine=null;this.state.dragging=false}
 hit(item,p,pad=0){return Math.hypot(p.x-item.x,p.y-item.y)<=((item.r||0)+pad)}
 act(amount,kind,x,y){
  const s=this.state;if(!s)return;s.actions+=amount;s.strokes++;
  this.callbacks.action?.(s.id,amount,kind,{x,y,actions:s.actions});if(s.total&&s.actions>=s.total&&!s.completed){s.completed=true;this.callbacks.complete?.(s.id)}
 }
 interact(p,first){
  const s=this.state,id=s.id;
  if(['bubble','popit','buttons','keyboard'].includes(id)){
   let changed=false;
   for(const it of s.items){
    const hit=id==='keyboard'?p.x>=it.x&&p.x<=it.x+it.w&&p.y>=it.y&&p.y<=it.y+it.h:this.hit(it,p,2);
    if(hit&&!it.done){it.done=true;changed=true;this.burst(it.x,it.y,it.color,8);this.act(1,id==='keyboard'?'key':'pop',it.x,it.y);this.callbacks.sound?.(id==='keyboard'?'key':id==='buttons'?'press':'pop',s.actions)}
   }
   if(id==='popit'&&s.items.every(it=>it.done)){s.flip++;s.completed=false;s.items.forEach(it=>{it.done=false;it.color=COLORS.popit[(COLORS.popit.indexOf(it.color)+1)%COLORS.popit.length]});this.callbacks.message?.('Turn it over. A fresh side awaits.')}
   if(changed&&id==='bubble'&&s.items.every(it=>it.done))this.callbacks.message?.('Every bubble found its little pop. ✳');
  }else if(id==='beads'){
   if(first){const item=s.items.find(q=>!q.done&&this.hit(q,p,7));if(item)s.dragItem={item,ox:p.x-item.x,oy:p.y-item.y}}
   else if(s.dragItem){s.dragItem.item.x=p.x-s.dragItem.ox;s.dragItem.item.y=p.y-s.dragItem.oy;const bowl=s.bowls.find(b=>Math.hypot(p.x-b.x,p.y-b.y)<b.r*1.65);if(bowl&&bowl.color===s.dragItem.item.color){s.dragItem.item.done=true;bowl.count++;s.dragItem=null;this.burst(p.x,p.y,bowl.color,12);this.act(1,'sparkle',p.x,p.y);this.callbacks.sound?.('sparkle',s.actions)}}
  }else if(id==='mosaic'){
   if(p.y>this.height-65){s.brush=COLORS.popit[clamp(Math.round((p.x-this.width/2)/42)+2,0,COLORS.popit.length-1)];return}
   const cell=s.items.find(q=>p.x>=q.x&&p.x<=q.x+q.w&&p.y>=q.y&&p.y<=q.y+q.h);
   if(cell&&!cell.done){cell.done=true;cell.color=s.brush;this.act(1,'press',p.x,p.y);this.callbacks.sound?.('press',s.actions)}
  }else if(id==='zen'){
   if(first){const rock=s.items.find(it=>this.hit(it,p,8));if(rock){s.dragItem={item:rock,ox:p.x-rock.x,oy:p.y-rock.y};return}s.activeLine=[p];s.lines.push(s.activeLine)}
   else if(s.dragItem){s.dragItem.item.x=p.x-s.dragItem.ox;s.dragItem.item.y=p.y-s.dragItem.oy}
   else if(s.activeLine){s.activeLine.push(p);if(s.activeLine.length%10===0)this.act(1,'brush',p.x,p.y)}
  }else if(id==='paint'){
   if(p.y>this.height-58){s.brush=COLORS.popit[clamp(Math.round((p.x-this.width/2)/42)+2,0,COLORS.popit.length-1)];return}
   s.dots.push({x:p.x,y:p.y,r:rand(13,36),color:s.brush});this.act(.3,'pour',p.x,p.y);if(first)this.callbacks.sound?.('pour',s.actions);
  }else if(id==='spinner'){
   if(first){s.dragging=true;s.lastAngle=Math.atan2(p.y-s.cy,p.x-s.cx)}
   else if(s.dragging){const a=Math.atan2(p.y-s.cy,p.x-s.cx);let d=a-s.lastAngle;if(d>Math.PI)d-=Math.PI*2;if(d< -Math.PI)d+=Math.PI*2;s.velocity=clamp(s.velocity+d*.12,-.45,.45);s.lastAngle=a}
  }else if(id==='leaf'){
   if(first){const leaf=s.items.find(q=>this.hit(q,p,15));if(leaf)s.dragItem={item:leaf,ox:p.x-leaf.x,oy:p.y-leaf.y};else{s.items.push({x:p.x,y:p.y,a:rand(-1,1),color:choose(['#7d9b75','#a5bb8a','#648d78'])});this.act(1,'soft',p.x,p.y)}}
   else if(s.dragItem){s.dragItem.item.x=p.x-s.dragItem.ox;s.dragItem.item.y=p.y-s.dragItem.oy}
  }else if(id==='slime'){
   s.stretch=p;if(first||Math.floor(s.actions)%4===0){this.act(1,'soft',p.x,p.y);this.callbacks.sound?.('soft',s.actions)}
  }else if(id==='foam'){
   if(first){s.foam.push({x:p.x,y:p.y,r:rand(13,29)});this.act(1,'soft',p.x,p.y);this.callbacks.sound?.('soft',s.actions)}
   else{s.foam.forEach(f=>{if(Math.hypot(f.x-p.x,f.y-p.y)<65){f.x+=(p.x-f.x)*.04;f.y+=(p.y-f.y)*.04}})}
  }else if(['soap','sand','carpet','carwash','crystal'].includes(id)){
   if(first){s.activeLine=[p];s.lines.push(s.activeLine)}
   else if(s.activeLine){s.activeLine.push(p);if(s.activeLine.length%4===0){this.act(.35,id==='soap'?'slice':'brush',p.x,p.y);if(s.activeLine.length%12===0)this.callbacks.sound?.(id==='soap'?'slice':'brush',s.actions)}}
   if(id==='carwash'||id==='crystal')s.shine=clamp(s.shine+.0025,0,1);
  }
 }
 burst(x,y,color,n=8){if(this.motion)return;for(let i=0;i<n;i++)this.particles.push({x,y,vx:rand(-2,2),vy:rand(-2.7,1),life:rand(18,38),color,size:rand(2,5)})}
 loop(t){if(!this.state)return;const s=this.state;if(s.id==='spinner'&&!this.motion){s.angle+=s.velocity*.8;s.velocity*=.988;if(Math.abs(s.velocity)<.0004)s.velocity=0}this.render();this.raf=requestAnimationFrame(time=>this.loop(time))}
 background(){const c=this.ctx,w=this.width,h=this.height,g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,this.state.gamePalette?.[0]||'#dce8dd');g.addColorStop(1,this.state.gamePalette?.[1]||'#c4d5ca');c.fillStyle=g;c.fillRect(0,0,w,h);const glow=c.createRadialGradient(w*.5,h*.44,10,w*.5,h*.44,Math.max(w,h)*.62);glow.addColorStop(0,'#ffffff35');glow.addColorStop(1,'#ffffff00');c.fillStyle=glow;c.fillRect(0,0,w,h)}
 render(){
  if(!this.state||!this.width||!this.height)return;const c=this.ctx,s=this.state,w=this.width,h=this.height,id=s.id;this.background();
  if(['bubble','popit','buttons'].includes(id)){if(id==='popit')rounded(c,w*.07,h*.07,w*.86,h*.86,26,'#ffffff45','#ffffff80');s.items.forEach(it=>this.drawBubble(it))}
  else if(id==='keyboard'){rounded(c,16,h*.13,w-32,h*.72,22,'#3d4850','#ffffff55');s.items.forEach(it=>{rounded(c,it.x,it.y,it.w,it.h,6,it.done?'#a7d4bd':'#ecede4','#87958b');c.fillStyle='#56635b';c.font='bold 12px sans-serif';c.textAlign='center';c.fillText(it.label,it.x+it.w/2,it.y+it.h*.62)})}
  else if(id==='beads'){s.bowls.forEach(b=>{c.fillStyle='#ffffff77';c.beginPath();c.ellipse(b.x,b.y,b.r*1.32,b.r*.62,0,0,Math.PI*2);c.fill();c.strokeStyle=b.color;c.lineWidth=5;c.stroke();c.fillStyle='#5c6b5d';c.font='12px sans-serif';c.textAlign='center';c.fillText(b.count,b.x,b.y+b.r+20)});s.items.forEach(it=>{if(it.done)return;c.fillStyle=it.color;c.beginPath();c.arc(it.x,it.y,it.r,0,Math.PI*2);c.fill();c.strokeStyle='#ffffffaa';c.lineWidth=2;c.stroke();c.fillStyle='#ffffff80';c.beginPath();c.arc(it.x-it.r*.3,it.y-it.r*.3,it.r*.23,0,Math.PI*2);c.fill()})}
  else if(id==='mosaic'){s.items.forEach(it=>rounded(c,it.x,it.y,it.w,it.h,2,it.color,'#ffffff70'));COLORS.popit.forEach((color,i)=>{c.fillStyle=color;c.beginPath();c.arc(w/2+(i-2)*42,h-28,13,0,Math.PI*2);c.fill()})}
  else if(id==='zen'){c.fillStyle='#ddc9a7';c.fillRect(0,0,w,h);c.strokeStyle='#c3ad87';c.lineWidth=2;for(let y=32;y<h;y+=31){c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y-15,w*.7,y+15,w,y);c.stroke()}s.lines.forEach(line=>this.drawLine(line,'#b18f66',7));s.items.forEach(it=>{c.fillStyle=it.color;c.beginPath();c.ellipse(it.x,it.y,it.r*1.25,it.r*.82,-.3,0,Math.PI*2);c.fill();c.strokeStyle='#e5e3cf';c.lineWidth=3;c.stroke()})}
  else if(id==='paint'){rounded(c,25,22,w-50,h-80,15,'#fffaf0','#ffffff');s.dots.forEach(d=>{const g=c.createRadialGradient(d.x,d.y,1,d.x,d.y,d.r);g.addColorStop(0,d.color);g.addColorStop(1,d.color+'00');c.fillStyle=g;c.beginPath();c.arc(d.x,d.y,d.r,0,Math.PI*2);c.fill()});COLORS.popit.forEach((color,i)=>{c.fillStyle=color;c.beginPath();c.arc(w/2+(i-2)*42,h-27,13,0,Math.PI*2);c.fill()})}
  else if(id==='spinner')this.drawSpinner();
  else if(id==='leaf')this.drawLeaves();
  else if(id==='slime')this.drawSlime();
  else if(id==='soap')this.drawSoap();
  else if(id==='sand')this.drawSand();
  else if(id==='carpet')this.drawCarpet();
  else if(id==='foam')this.drawFoam();
  else if(id==='carwash')this.drawCar();
  else if(id==='crystal')this.drawCrystal();
  this.drawParticles();
 }
 drawBubble(it){const c=this.ctx,r=it.r,g=c.createRadialGradient(it.x-r*.35,it.y-r*.4,2,it.x,it.y,r*1.2);g.addColorStop(0,'#fff');g.addColorStop(.24,it.color);g.addColorStop(1,'#788e88');c.globalAlpha=it.done?.55:1;c.fillStyle=g;c.beginPath();c.arc(it.x,it.y,r*(it.done?.68:1),0,Math.PI*2);c.fill();c.strokeStyle='#ffffffaa';c.lineWidth=2;c.beginPath();c.arc(it.x,it.y,r*.72,Math.PI*1.05,Math.PI*1.72);c.stroke();if(it.done){c.strokeStyle='#ffffffb0';c.beginPath();c.moveTo(it.x-r*.2,it.y);c.lineTo(it.x+r*.2,it.y);c.stroke()}c.globalAlpha=1}
 drawLine(line,color,width){if(!line||line.length<2)return;const c=this.ctx;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();line.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke()}
 drawSlime(){const c=this.ctx,w=this.width,h=this.height,s=this.state,x=s.stretch?.x||w*.5,y=s.stretch?.y||h*.55;const g=c.createRadialGradient(x-55,y-55,4,x,y,w*.33);g.addColorStop(0,'#fff');g.addColorStop(.27,'#bce7df');g.addColorStop(.78,'#92c8c6');g.addColorStop(1,'#849dba');c.fillStyle=g;c.beginPath();c.moveTo(w*.2,h*.6);c.bezierCurveTo(w*.18,h*.27,w*.4,h*.28,w*.5,h*.42);c.bezierCurveTo(w*.68,h*.21,w*.84,h*.4,w*.8,h*.62);c.bezierCurveTo(w*.76,h*.86,w*.27,h*.83,w*.2,h*.6);c.fill();for(let i=0;i<30;i++){const px=w*.5+Math.sin(i*4.1)*w*.24,py=h*.56+Math.cos(i*2.8)*h*.14;c.fillStyle='#ffffff90';c.beginPath();c.arc(px,py,2+i%3,0,Math.PI*2);c.fill()}}
 drawSoap(){const c=this.ctx,w=this.width,h=this.height;rounded(c,w*.16,h*.23,w*.68,h*.5,27,'#f6e9e9','#fff');const g=c.createLinearGradient(0,h*.25,0,h*.7);g.addColorStop(0,'#f2d2d9');g.addColorStop(1,'#d9b0c2');rounded(c,w*.18,h*.26,w*.64,h*.44,24,g,'#ffffffaa');this.state.lines.forEach((line,i)=>this.drawLine(line,'#fff9',5+i%3*2))}
 drawSand(){const c=this.ctx,w=this.width,h=this.height;rounded(c,w*.1,h*.16,w*.8,h*.68,24,'#e4c99d','#fff2d6');c.fillStyle='#d0ae7c';c.fillRect(w*.115,h*.43,w*.77,h*.39);this.state.lines.forEach(line=>this.drawLine(line,'#b28d5f',10))}
 drawCarpet(){const c=this.ctx,w=this.width,h=this.height;rounded(c,w*.1,h*.16,w*.8,h*.68,22,'#aa8eb3','#e9d9ef');for(let i=0;i<22;i++){c.strokeStyle=i<this.state.strokes*1.2?'#f0d5e9':'#94749c';c.lineWidth=4;c.beginPath();c.moveTo(w*.14+i*w*.034,h*.2);c.lineTo(w*.14+i*w*.034,h*.8);c.stroke()}this.state.lines.forEach(line=>this.drawLine(line,'#f7e7f3',10))}
 drawFoam(){const c=this.ctx;this.state.foam.forEach((f,i)=>{const g=c.createRadialGradient(f.x-f.r*.28,f.y-f.r*.3,1,f.x,f.y,f.r);g.addColorStop(0,'#fff');g.addColorStop(.5,i%2?'#d9eff0':'#e5d9ed');g.addColorStop(1,'#aec9ce');c.fillStyle=g;c.beginPath();c.arc(f.x,f.y,f.r,0,Math.PI*2);c.fill();c.strokeStyle='#ffffffaa';c.stroke()})}
 drawCar(){const c=this.ctx,w=this.width,h=this.height,shine=this.state.shine;c.fillStyle='#9cc7cf';c.fillRect(0,h*.68,w,h*.32);rounded(c,w*.18,h*.46,w*.64,h*.22,30,'#598ba8','#f4ffff');c.fillStyle='#c5e2e4';c.beginPath();c.moveTo(w*.31,h*.46);c.lineTo(w*.42,h*.31);c.lineTo(w*.68,h*.31);c.lineTo(w*.77,h*.46);c.fill();rounded(c,w*.43,h*.34,w*.2,h*.1,8,'#89b8c7');[.31,.69].forEach(p=>{c.fillStyle='#3f4c54';c.beginPath();c.arc(w*p,h*.68,24,0,Math.PI*2);c.fill();c.fillStyle='#d5e1e2';c.beginPath();c.arc(w*p,h*.68,10,0,Math.PI*2);c.fill()});c.fillStyle='#ffffffbb';for(let i=0;i<Math.floor(shine*45);i++){c.beginPath();c.arc(rand(w*.2,w*.8),rand(h*.3,h*.68),rand(2,5),0,Math.PI*2);c.fill()}}
 drawCrystal(){const c=this.ctx,w=this.width,h=this.height,s=this.state;c.save();c.translate(w/2,h*.5);c.rotate(-.12);const g=c.createLinearGradient(-80,-110,90,120);g.addColorStop(0,'#efffff');g.addColorStop(.45,'#9ecedb');g.addColorStop(1,'#8394c0');c.fillStyle=g;c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(0,-130);c.lineTo(90,-28);c.lineTo(55,100);c.lineTo(-65,100);c.lineTo(-95,-20);c.closePath();c.fill();c.stroke();c.fillStyle='#ffffff55';c.beginPath();c.moveTo(0,-130);c.lineTo(8,50);c.lineTo(-65,100);c.lineTo(-95,-20);c.closePath();c.fill();c.restore();c.fillStyle='#536b75';c.font='13px sans-serif';c.textAlign='center';c.fillText('POLISH '+Math.round(s.shine*100)+'%',w/2,h*.84)}
 drawSpinner(){const c=this.ctx,s=this.state;c.save();c.translate(s.cx,s.cy);c.rotate(s.angle);for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI*2/3);const g=c.createRadialGradient(0,-73,5,0,-73,55);g.addColorStop(0,'#fff');g.addColorStop(.38,COLORS.popit[i]);g.addColorStop(1,'#718d83');c.fillStyle=g;c.beginPath();c.arc(0,-73,48,0,Math.PI*2);c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke();c.restore()}c.fillStyle='#faf6e9';c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.fill();c.fillStyle='#778d7d';c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill();c.restore();c.fillStyle='#647968';c.font='12px sans-serif';c.textAlign='center';c.fillText('DRAG AROUND THE CENTER TO SPIN',this.width/2,this.height-22)}
 drawLeaves(){const c=this.ctx,w=this.width,h=this.height;rounded(c,w*.13,h*.1,w*.74,h*.8,12,'#fff9e9','#ddc9a7');this.state.items.forEach(it=>{c.save();c.translate(it.x,it.y);c.rotate(it.a);c.fillStyle=it.color;c.beginPath();c.ellipse(0,0,18,39,0,0,Math.PI*2);c.fill();c.strokeStyle='#e8f1d9';c.lineWidth=2;c.beginPath();c.moveTo(-12,0);c.lineTo(12,0);c.stroke();c.restore()})}
 drawParticles(){const c=this.ctx;this.particles=this.particles.filter(p=>p.life>0);this.particles.forEach(p=>{c.globalAlpha=Math.max(0,p.life/38);c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,p.size,0,Math.PI*2);c.fill();p.x+=p.vx;p.y+=p.vy;p.vy+=.07;p.life--});c.globalAlpha=1}
 destroy(){this.stop();this.resizeObserver?.disconnect();this.particles=[];this.state=null}
}