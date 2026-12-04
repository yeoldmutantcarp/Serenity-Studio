const KEY='serenity-studio-v2';
const defaults={score:0,played:{},favorites:[],lastGame:'bubble',sound:true,motion:false,hints:true,ambient:false,compact:false};
function safeParse(value){try{return JSON.parse(value)}catch{return null}}
export class Store{
 constructor(){let saved={};try{saved=safeParse(localStorage.getItem(KEY))||{}}catch{}this.state={...defaults,...saved};this.listeners=new Set()}
 get(){return this.state}
 update(patch){this.state={...this.state,...patch};this.persist();this.emit();return this.state}
 record(gameId,amount=1){const played={...this.state.played,[gameId]:(this.state.played[gameId]||0)+amount};return this.update({played,score:this.state.score+amount,lastGame:gameId})}
 toggleFavorite(id){const favorites=new Set(this.state.favorites);favorites.has(id)?favorites.delete(id):favorites.add(id);this.update({favorites:[...favorites]});return favorites.has(id)}
 isFavorite(id){return this.state.favorites.includes(id)}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn)}
 emit(){this.listeners.forEach(fn=>fn(this.state))}
 persist(){try{localStorage.setItem(KEY,JSON.stringify(this.state))}catch(error){console.warn('Could not save Serenity Studio preferences.',error)}}
 clear(){this.state={...defaults};this.persist();this.emit()}
}
