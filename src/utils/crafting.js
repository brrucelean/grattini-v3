import {ITEM_DEFS,GRATTATORE_DEFS,makeGrattatore} from "../data/items.js";
import {MAX_ITEMS} from "../data/theme.js";
export const recipes=[
  {id:"ditale",tag:"Grattatore",parts:["bottone","cerotto"]},
  {id:"sigarettaErba",tag:"Consumabile",parts:["erba","sigaretta"]},
  {id:"benda",tag:"Protezione",parts:["cerotto","cremaRinforzante"]},
  {id:"fasciaPolso",tag:"Duello",parts:["benda","cerotto"]},
  {id:"plettro",tag:"Grattatore",parts:["discoRotto","coltelloAffilato"]},
  {id:"timbroVincente",tag:"Biglietti",parts:["smalto","bottone"]},
  {id:"sieroRicrescita",tag:"Cura",parts:["disinfettante","cremaRinforzante"]},
  {id:"guantoFerro",tag:"Duello",parts:["fasciaPolso","bullone"]},
].map(r=>({...r,...(ITEM_DEFS[r.id]||GRATTATORE_DEFS[r.id])}));
export function findPair([a,b]){
  if(a===b)return null;
  return recipes.find(r=>r.parts.includes(a)&&r.parts.includes(b))||null;
}
export const hasPart=(p,id)=>p.items.includes(id)||p.grattatori.some(g=>g.id===id&&g.usesLeft>0);
export function recipeBlock(p,r){
  if(!r)return "Ricetta sconosciuta";
  if(!r.parts.every(id=>hasPart(p,id)))return "Manca materiale";
  if(ITEM_DEFS[r.id] && p.items.length>=MAX_ITEMS && !r.parts.some(id=>p.items.includes(id)))return "Zaino pieno";
  return "";
}
// Il risultato è sempre un pezzo fisico. Nessuna attivazione alla creazione.
export function preparePair(p,id){
  const r=recipes.find(r=>r.id===id);
  if(recipeBlock(p,r))return p;
  const items=p.items.slice(),grattatori=p.grattatori.slice();
  let equippedGrattatore=p.equippedGrattatore;
  for(const part of r.parts){
    const i=items.indexOf(part);
    if(i>=0){items.splice(i,1);continue;}
    const j=grattatori.findIndex(g=>g.id===part&&g.usesLeft>0);
    if(j<0)return p;
    grattatori.splice(j,1);
    if(equippedGrattatore?.inventoryIdx===j)equippedGrattatore=null;
    else if(equippedGrattatore?.inventoryIdx>j)equippedGrattatore={...equippedGrattatore,inventoryIdx:equippedGrattatore.inventoryIdx-1};
  }
  if(GRATTATORE_DEFS[id])grattatori.unshift(makeGrattatore(id));
  else items.unshift(id);
  if(GRATTATORE_DEFS[id]&&equippedGrattatore)equippedGrattatore={...equippedGrattatore,inventoryIdx:equippedGrattatore.inventoryIdx+1};
  return {...p,items,grattatori,equippedGrattatore,knownRecipes:[...new Set([...(p.knownRecipes||[]),id])]};
}
export function buyHerb(p){
  if(p.items.length>=MAX_ITEMS||p.money<8)return p;
  return {...p,money:Math.round((p.money-8)*100)/100,items:[...p.items,"erba"]};
}
