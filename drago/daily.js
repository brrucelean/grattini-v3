import {bite} from '../src/utils/nightGames.js';

export function dayKey(date=new Date()){
  const it = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"});
  return it.format(date);
}
export function getDay(day,today=dayKey()){
  if(!/^20\d\d-\d\d-\d\d$/.test(day)||day>today) return today;
  const parsed=new Date(day+"T12:00:00Z");
  return Number.isFinite(parsed.getTime())&&dayKey(parsed)===day?day:today;
}
export function draw(day){
  let seed=Number(day.split('-').join(''));
  const tiles=['gold','gold','gold','gold','ruby','incense','incense','incense','fire','fire','fire','fire'];
  for(let i=tiles.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor((seed/4294967296)*(i+1));
    [tiles[i],tiles[j]]=[tiles[j],tiles[i]];
  }
  return tiles.map(kind=>({kind,amount:kind==='gold'?7:0}));
}
export const limit=5;
export function play(board,actions){
  let pot={gold:0,ruby:false,heat:0,loot:0},done=false;
  const picks=[];
  for(const n of Array.isArray(actions)?actions:[]){
    if(done)break;
    if(n==="stop"&&pot.loot>0){done=true;break}
    if(!Number.isInteger(n)||!board[n]||picks.includes(n))continue;
    picks.push(n);
    pot=bite(pot,board[n]);
    done=pot.heat>=2||picks.length===limit;
  }
  return {...pot,picks,done};
}
