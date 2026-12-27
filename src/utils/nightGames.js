import {shuffle} from "./random.js";

export function mintNotes(card) {
  const item=card.cells.find(c=>c.isItem);
  // Cinque titoli da esaminare, un solo AB. La matrice del biglietto
  // decide se il titolo autentico è nella fascia alta o fra i tagli piccoli.
  const large=shuffle(Array.from({length:29},(_,i)=>18+i).filter(n=>n!==card.prize));
  const small=shuffle([2,4,5,7]);
  const amounts=[card.prize || large.pop(),large.pop(),large.pop(),small[0],small[1],
    1000000,500000,large.pop(),large.pop()];
  const good=card.prize?0:3;
  const serials=shuffle(amounts.map((_,i)=>3140+i*113));
  return shuffle(amounts.map((amount,i)=>{
    if(i===8 && item) return {...item,kind:"item"};
    const real=i===good;
    return {amount,real,symbol:"€",serial:(real?"AB":"BA")+"-"+serials[i],
      offset:i>=5,scratched:false};
  }));
}

export function dragonTeeth(card,malocchio=false) {
  const item=card.cells.find(c=>c.isItem);
  const hoard=card.isWinner ? Math.max(32,Math.round(card.prize/2)) : 30;
  const gold=Math.floor(hoard/4);
  const kinds=["fire","fire","fire","fire","incense","incense","incense","ruby","gold","gold","gold","gold"];
  return shuffle(kinds.map((kind,i)=>{
    if(i===8 && item) return {...item,kind:"item"};
    if(i<2 && malocchio) kind="incense";
    return {kind,smoke:i===3,symbol:kind,scratched:false,amount:kind==="gold" ? (i===11 ? hoard-3*gold : gold) : 0};
  }));
}
export function bite(state,tooth,shield=false) {
  const heat=Math.max(0,state.heat+(tooth.kind==="fire" && !shield?1:tooth.kind==="incense"?-1:0));
  const gold=state.gold+(tooth.amount||0);
  const ruby=state.ruby||tooth.kind==="ruby";
  return {heat,gold,ruby,loot:heat>=2?0:Math.min(155,gold*(ruby?2:1))};
}

const symbols={"🍀":["quadrifoglio","quadrifogli"],"⭐":["stella","stelle"],"🌙":["luna","lune"],
 "🌈":["arcobaleno","arcobaleni"],"🐞":["coccinella","coccinelle"],"💫":["cometa","comete"]};
export function catLeader(cells) {
  return Object.keys(symbols).map(s=>[s,cells.filter(c=>c.scratched&&!c.isItem&&c.symbol===s).length])
    .sort((a,b)=>b[1]-a[1])[0];
}
export function catMiss(cells) {
  const seen=cells.filter(c=>c.scratched&&!c.isItem);
  const j=seen.filter(c=>c.isJolly).length;
  const [name,count]=catLeader(seen);
  return count ? count+" "+symbols[name][Number(count>1)]+(j?" + "+j+" jolly":"")+" = "+(count+j)+" su 4. "+(count+j===3?"Ne mancava uno.":"Servono quattro simboli uguali.") : "Servono quattro simboli uguali.";
}

export const toothRelic={id:"denteOro",effect:"goldTooth",name:"Dente d’oro",emoji:"🦷",desc:"La prima grattata a mano di ogni nuovo biglietto non consuma l’unghia."};

export function offerings(player) {
  return (player?.nails||[]).flatMap((n,i)=>i!==player.activeNail && n.state!=="morta" && !n.implant && !n.heldItem ? [i] : []).reverse().slice(0,2);
}

// L’unico dente marchiato è pubblico. Nessun controllo sul resto della dentatura.
export function toothMark(tile,heat,pair){
  if(!tile.smoke||tile.scratched)return null;
  return heat===1&&pair==="tempra"?"ice":"fire";
}

const canScan=t=>t?.scratched&&!t.isItem&&!t.offset&&!t.checked;

export function uvTwin(tiles,i,pair){
  if(pair!=="carbone"||tiles.some(t=>t.checked))return -1;
  const j=tiles.length-1-i;
  return j!==i&&canScan(tiles[i])&&canScan(tiles[j])?j:-1;
}

export const uvLeft=tiles=>3-tiles.filter(t=>t.checked&&!t.echo).length;
export function checkNote(tiles,i,pair){
  if(!canScan(tiles[i])||uvLeft(tiles)<=0||tiles.some(t=>t.checked&&t.real))return tiles;
  const twin=uvTwin(tiles,i,pair);
  return tiles.map((t,j)=>i===j||j===twin?{...t,checked:true,echo:j===twin}:t);
}
