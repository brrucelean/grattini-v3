import {shuffle} from "./random.js";

export function mintNotes(card) {
  const item=card.cells.find(c=>c.isItem);
  // Solo la matrice originale può pagare il premio pieno. I falsi credibili
  // hanno le stesse cifre di un titolo buono, quelli milionari sono esche.
  const plausible=()=>18+Math.round(28*Math.random());
  const amounts=[1000000,500000,card.prize || plausible(),plausible(),plausible(),plausible(),plausible(),4,2];
  return shuffle(amounts.map((amount,i)=>{
    if(i===5 && item) return {...item,kind:"item"};
    const real=(i===2 && !!card.prize) || (i===8 && card.isWinner) || (i===7 && Math.random()<.25);
    return {amount,real,symbol:"€",serial:(real?"AB":"BA")+"-"+(3140+i*113),
      offset:!real && (i<2 || Math.random()<.35),scratched:false};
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

export function uvTwin(tiles,i,pair){
  if(pair!=="carbone"||tiles.some(t=>t.checked))return -1;
  const j=tiles.length-1-i;
  return j!==i&&tiles[i]?.scratched&&!tiles[i].isItem&&tiles[j]?.scratched&&!tiles[j].isItem?j:-1;
}

export const uvLeft=tiles=>3-tiles.filter(t=>t.checked&&!t.echo).length;
export function checkNote(tiles,i,pair){
  if(!tiles[i]?.scratched||tiles[i].isItem||tiles[i].checked||uvLeft(tiles)<=0)return tiles;
  const twin=uvTwin(tiles,i,pair);
  return tiles.map((t,j)=>i===j||j===twin?{...t,checked:true,echo:j===twin}:t);
}
