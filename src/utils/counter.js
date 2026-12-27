import {BIOMES,BOSS_MIN_MONEY} from "../data/biomes.js";
import {roundMoney} from "./money.js";
import {RELIC_DEFS} from "../data/items.js";

// Il sigillo è un limite di spesa dal tabaccaio. I soldi restano nel saldo.
export const entrance=zone=>BOSS_MIN_MONEY[BIOMES[zone].boss];
export const availableCash=p=>Math.max(0,roundMoney(p.money-(p.sealedFor||0)));
export function sealEnvelope(p,zone){
  const target=entrance(zone);
  if(p.sealedFor||p.money<target)return p;
  return {...p,sealedFor:target};
}
export function breakSeal(p){
  return p.sealedFor?{...p,sealedFor:0}:p;
}
export function pawnQuote(relic){
  const advance=relic?.rarity==="epica"?60:40;
  return {advance,due:advance+5};
}
export const pawnable=p=>(p.relics||[]).filter(r=>Object.hasOwn(RELIC_DEFS,r.id));
export function pawnRelic(p,zone,id){
  const relic=pawnable(p).find(r=>r.id===id);
  if(!relic||p.pledge||p.pawnZone===zone)return p;
  const terms=pawnQuote(relic);
  return {...p,pawnZone:zone,pledge:{relic,...terms},money:roundMoney(p.money+terms.advance),
    relics:p.relics.filter(r=>r.id!==id)};
}
export function recoverRelic(p){
  const loan=p.pledge;
  if(!loan||availableCash(p)<loan.due)return p;
  return {...p,pledge:null,money:roundMoney(p.money-loan.due),relics:[...p.relics,loan.relic]};
}
// Alla soglia respinti si tiene la ricevuta. Solo l'ingresso in duello la annulla.
export function enterBoss(p){
  const next=breakSeal(p);
  if(!p.pledge)return next;
  return {...next,pledge:null,forfeited:[...(p.forfeited||[]),p.pledge.relic]};
}

export function recoverAtGate(p,minMoney){
  if(!p.pledge || roundMoney(p.money-p.pledge.due)<minMoney)return p;
  return recoverRelic(p);
}
