import {GAMES,getGame} from './catalog.js';
import {Store} from './store.js';
import {AudioStudio} from './audio.js';
import {GameEngine as ClassicGameEngine} from './engine.js';
window.__serenityDiagnostics={phase:'starting',renderer:'unknown',importError:null,constructorError:null,sceneError:null};
let GameEngine;
let rendererMode='3D';
try{
 ({GameEngine}=await import('./renderer/realism-engine.js'));
 window.__serenityDiagnostics.phase='3d-module-loaded';
 window.__serenityDiagnostics.renderer='3D';
}catch(error){
 window.__serenityDiagnostics.phase='module-import-failed';
 window.__serenityDiagnostics.importError=String(error?.stack||error);
 console.error('Three.js module import failed.',error);
 GameEngine=ClassicGameEngine;
 rendererMode='CLASSIC';
 window.__serenityDiagnostics.renderer='CLASSIC';
}
const $=selector=>document.querySelector(selector);
const store=new Store();
const audio=new AudioStudio();
const home=$('#homeView');
const gameView=$('#gameView');
const grid=$('#toyGrid');
const search=$('#searchInput');
const empty=$('#emptyState');
const everythingCount=document.querySelector('.category-tab[data-category="all"] span');
if(everythingCount)everythingCount.textContent=String(GAMES.length);
let currentId=null;
let sessionActions=0;
let activeCategory='all';

const engineCallbacks={
 action:(id,amount,kind,point)=>{
  sessionActions+=amount;
  $('#sessionActions').textContent=String(Math.floor(sessionActions));
  $('#stageCounter').textContent=Math.floor(sessionActions)+' '+(getGame(id)?.countLabel||'moments');
  store.record(id,amount);
  $('#canvasHint').classList.add('is-hidden');
 },
 sound:(kind,n)=>audio.play(kind,n),
 complete:id=>{
  const stamp=$('#completionStamp');
  stamp.classList.add('is-visible');
  stamp.textContent='Beautifully done ✳';
  window.setTimeout(()=>stamp.classList.remove('is-visible'),2400);
 },
 message:text=>toast(text),
 finish:(profile,index,total)=>{if(profile)$('#finishLabel').textContent=profile.label},
 sceneReady:(id)=>{$('#savedStatus').textContent=rendererMode==='3D'?'REAL-TIME 3D / PBR STUDIO':'CLASSIC CANVAS MODE'}
};
let engine;
try{
 engine=new GameEngine($('#gameCanvas'),engineCallbacks);
}catch(error){
 console.warn('WebGL could not be initialized; using the classic renderer.',error);
 GameEngine=ClassicGameEngine;
 rendererMode='CLASSIC';
 window.__serenityDiagnostics.phase='webgl-constructor-failed';
 window.__serenityDiagnostics.constructorError=String(error?.stack||error);
 window.__serenityDiagnostics.renderer='CLASSIC';
 const previousCanvas=$('#gameCanvas');
 const fallbackCanvas=document.createElement('canvas');
 fallbackCanvas.id='gameCanvas';
 fallbackCanvas.setAttribute('aria-label','Interactive mini game area');
 previousCanvas.replaceWith(fallbackCanvas);
 engine=new GameEngine(fallbackCanvas,engineCallbacks);
 $('#stageQuality').textContent='CLASSIC';
 $('#savedStatus').textContent='CLASSIC FALLBACK / '+String(error?.message||error).slice(0,48);
}

function toast(message){
 const el=$('#toast');
 el.textContent=message;
 el.classList.add('show');
 window.clearTimeout(toast.timer);
 toast.timer=window.setTimeout(()=>el.classList.remove('show'),1900);
}

function renderGrid(){
 const state=store.get();
 const query=search.value.trim().toLowerCase();
 const filtered=GAMES.filter(game=>{
  const categoryMatch=activeCategory==='all'||(activeCategory==='saved'?state.favorites.includes(game.id):game.category===activeCategory);
  const queryMatch=!query||(game.title+' '+game.subtitle+' '+game.category).toLowerCase().includes(query);
  return categoryMatch&&queryMatch;
 });
 grid.innerHTML=filtered.map(game=>{
  const saved=state.favorites.includes(game.id);
  return '<button class="toy-card" data-game="'+game.id+'" style="--art-bg:linear-gradient(140deg,'+game.palette[0]+','+game.palette[1]+')">'+
   '<div class="toy-art toy-art--'+game.id+'"><span class="toy-art-stage"></span><span class="toy-art-object"></span><span class="toy-art-object-secondary"></span><span class="toy-art-detail"></span><span class="toy-art-glint"></span><span class="toy-art-kicker">'+game.tag+'</span></div>'+
   '<div class="toy-card-copy"><div class="toy-card-top"><h3>'+game.title+'</h3><span class="favorite-mark '+(saved?'is-saved':'')+'">'+(saved?'♥':'♡')+'</span></div>'+
   '<p>'+game.subtitle+'</p><div class="toy-card-meta"><span>'+game.tag+'</span><span class="launch">OPEN ↗</span></div></div></button>';
 }).join('');
 empty.hidden=filtered.length!==0;
 grid.hidden=filtered.length===0;
 grid.querySelectorAll('[data-game]').forEach(card=>card.addEventListener('click',()=>openGame(card.dataset.game)));
 $('#toysExplored').textContent=Object.keys(state.played).length;
}

function setCategory(id){
 activeCategory=id;
 document.querySelectorAll('.category-tab').forEach(tab=>tab.classList.toggle('is-active',tab.dataset.category===id));
 renderGrid();
}

function syncPreferences(){
 const state=store.get();
 audio.setEnabled(state.sound);
 if(state.ambient)audio.startAmbient();
 else audio.stopAmbient();
 $('#soundGlyph').textContent=state.sound?'♫':'♩';
 $('#stageSound').innerHTML=(state.sound?'♫':'♩')+' <span>Sound '+(state.sound?'on':'off')+'</span>';
 $('#prefSound').checked=state.sound;
 $('#prefMotion').checked=state.motion;
 $('#prefHints').checked=state.hints;
 $('#prefAmbient').checked=state.ambient;
 engine.motion=state.motion;
}

function openGame(id){
 const game=getGame(id);
 if(!game)return;
 currentId=id;
 sessionActions=0;
 home.hidden=true;
 gameView.hidden=false;
 document.body.classList.add('playing');
 $('#activeIcon').textContent='';$('#activeIcon').className='game-aside-icon game-aside-icon--'+id;
 $('#activeTitle').textContent=game.title;
 $('#activeDescription').textContent=game.description;
 $('#activeInstruction').textContent=game.instruction;
 $('#stageLabel').textContent=game.tag;
 $('#stageMood').textContent=game.mood;
 $('#stageCounter').textContent='0 '+game.countLabel;
 $('#sessionActions').textContent='0';
 $('#gameFavorite').classList.toggle('is-saved',store.isFavorite(id));
 $('#gameFavorite').textContent=store.isFavorite(id)?'♥':'♡';
 $('#completionStamp').classList.remove('is-visible');
 $('#canvasHint').textContent=game.instruction;
 $('#canvasHint').classList.toggle('is-hidden',!store.get().hints);
 engine.resize();
 engine.motion=store.get().motion;
 try{
  engine.start(id);
  const rendererInfo=engine.inspect?.();
  if(rendererInfo){
   window.__serenityDiagnostics.phase='3d-scene-ready';
   window.__serenityDiagnostics.scene=rendererInfo;
   window.__serenityDiagnostics.renderer='3D';
   $('#savedStatus').textContent='REAL-TIME 3D / '+rendererInfo.interactiveObjects+' TACTILE OBJECTS';
  }else{
   window.__serenityDiagnostics.phase='classic-scene-ready';
   window.__serenityDiagnostics.renderer='CLASSIC';
   $('#savedStatus').textContent='CLASSIC CANVAS MODE';
  }
 }catch(error){
  window.__serenityDiagnostics.phase='scene-build-failed';
  window.__serenityDiagnostics.sceneError=String(error?.stack||error);
  console.error('3D toy scene construction failed.',error);
  engine.destroy?.();
  const previousCanvas=$('#gameCanvas');
  const fallbackCanvas=document.createElement('canvas');
  fallbackCanvas.id='gameCanvas';
  fallbackCanvas.setAttribute('aria-label','Interactive mini game area');
  previousCanvas.replaceWith(fallbackCanvas);
  engine=new ClassicGameEngine(fallbackCanvas,engineCallbacks);
  rendererMode='CLASSIC';
  engine.motion=store.get().motion;
  engine.start(id);
  $('#stageQuality').textContent='CLASSIC';
  $('#savedStatus').textContent='3D FALLBACK / '+String(error?.message||error).slice(0,44);
 }
 $('#finishLabel').textContent='Frosted Pearl';
 $('#stageQuality').textContent=engine.quality?.toUpperCase?.()||'CLASSIC';
 $('#stageLabel').textContent=(rendererMode==='3D'?'3D STUDIO / ':'CLASSIC STUDIO / ')+game.tag;
 store.update({lastGame:id});
 renderGrid();
 syncPreferences();
 window.scrollTo({top:0,behavior:store.get().motion?'auto':'smooth'});
}

function goHome(){
 engine.stop();
 currentId=null;
 gameView.hidden=true;
 home.hidden=false;
 document.body.classList.remove('playing');
 renderGrid();
 window.scrollTo({top:0,behavior:store.get().motion?'auto':'smooth'});
}

function nextGame(){
 const index=GAMES.findIndex(game=>game.id===currentId);
 openGame(GAMES[(index+1)%GAMES.length].id);
}

function toggleSound(){
 store.update({sound:!store.get().sound});
 syncPreferences();
 if(store.get().sound)audio.play('sparkle');
}

function showSettings(){
 $('#settingsModal').hidden=false;
 $('#prefSound').focus();
}

function hideSettings(){
 $('#settingsModal').hidden=true;
}

$('#categoryTabs').addEventListener('click',event=>{
 const tab=event.target.closest('[data-category]');
 if(tab)setCategory(tab.dataset.category);
});
search.addEventListener('input',renderGrid);
$('#clearSearch').addEventListener('click',()=>{
 search.value='';
 setCategory('all');
});
$('#surpriseButton').addEventListener('click',()=>{
 openGame(GAMES[Math.floor(Math.random()*GAMES.length)].id);
});
$('#resumeButton').addEventListener('click',()=>{
 openGame(store.get().lastGame||'bubble');
});
$('#backHome').addEventListener('click',goHome);
$('#nextGame').addEventListener('click',nextGame);
$('#resetGame').addEventListener('click',()=>{
 sessionActions=0;
 $('#sessionActions').textContent='0';
 $('#stageCounter').textContent='0 '+getGame(currentId).countLabel;
 $('#completionStamp').classList.remove('is-visible');
 engine.reset();
 $('#canvasHint').classList.remove('is-hidden');
 toast('A fresh little start.');
});
$('#gameFavorite').addEventListener('click',()=>{
 const saved=store.toggleFavorite(currentId);
 $('#gameFavorite').textContent=saved?'♥':'♡';
 $('#gameFavorite').classList.toggle('is-saved',saved);
 renderGrid();
 toast(saved?'Saved to your little shelf.':'Removed from saved toys.');
});
$('#soundToggle').addEventListener('click',toggleSound);
$('#stageSound').addEventListener('click',toggleSound);
$('#settingsOpen').addEventListener('click',showSettings);
document.querySelectorAll('[data-close-settings]').forEach(button=>button.addEventListener('click',hideSettings));
$('#settingsModal').addEventListener('click',event=>{
 if(event.target===$('#settingsModal'))hideSettings();
});
$('#prefSound').addEventListener('change',event=>{
 store.update({sound:event.target.checked});
 syncPreferences();
});
$('#prefMotion').addEventListener('change',event=>{
 store.update({motion:event.target.checked});
 syncPreferences();
});
$('#prefHints').addEventListener('change',event=>{
 store.update({hints:event.target.checked});
 syncPreferences();
 $('#canvasHint').classList.toggle('is-hidden',!event.target.checked);
});
$('#prefAmbient').addEventListener('change',event=>{
 store.update({ambient:event.target.checked});
 syncPreferences();
});
$('#clearProgress').addEventListener('click',()=>{
 if(confirm('Clear saved score, favourites and preferences on this device?')){
  store.clear();
  syncPreferences();
  renderGrid();
  hideSettings();
  toast('Your shelf is fresh again.');
 }
});
$('#viewToggle').addEventListener('click',()=>{
 grid.classList.toggle('is-compact');
 store.update({compact:grid.classList.contains('is-compact')});
});
$('#gameHow').addEventListener('click',()=>{
 const game=getGame(currentId);
 if(game)toast(game.instruction);
});
$('#stageFinish').addEventListener('click',()=>{
 const profile=engine.cycleFinish?.();
 if(profile){$('#finishLabel').textContent=profile.label;toast('Finish: '+profile.label)}
 else toast('Realistic finishes need WebGL in this browser.');
});
$('#stageQuality').addEventListener('click',()=>{
 const quality=engine.cycleQuality?.();
 if(quality){$('#stageQuality').textContent=quality.toUpperCase();toast('Render quality: '+quality.toUpperCase())}
});
$('#stageHint').addEventListener('click',()=>{
 const hint=$('#canvasHint');
 hint.textContent=getGame(currentId)?.instruction||'Take your time.';
 hint.classList.remove('is-hidden');
});
$('#gameFullscreen').addEventListener('click',async()=>{
 const target=$('.stage-wrap');
 try{
  if(!document.fullscreenElement)await target.requestFullscreen();
  else await document.exitFullscreen();
 }catch{toast('Fullscreen is not available here.')}
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'){
  if(!$('#settingsModal').hidden)hideSettings();
  else if(currentId)goHome();
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)engine.stop();
 else if(currentId){engine.resize();engine.resume()}
});
$('#year').textContent=new Date().getFullYear();
if(store.get().compact)grid.classList.add('is-compact');
syncPreferences();
renderGrid();
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
 window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(error=>console.info('Offline cache unavailable:',error)));
}
