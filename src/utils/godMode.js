import {ITEM_DEFS,GRATTATORE_DEFS,makeGrattatore,RELIC_DEFS} from "../data/items.js";
import {TOKENS} from "../data/tokens.js";
import {ticketHistory} from "./runLedger.js";
import {CARD_TYPES} from "../data/cards.js";
import {generateCard} from "./card.js";
import {refreshTools} from "./grattatore.js";
import {recipes} from "./crafting.js";

const ids=Object.keys(TOKENS);
const items=Object.keys(ITEM_DEFS), tools=Object.keys(GRATTATORE_DEFS);
const relics=Object.keys(RELIC_DEFS).map(id=>({id,...RELIC_DEFS[id]}));
const fortune=5;

// Refill between encounters only. Preserve the pocket order, duplicates bought
// by the player and the index of the tool in hand.
export function refillGod(p){
  if(!p?.godMode)return p;
  const grattatori=p.grattatori.map(g=>makeGrattatore(g.id));
  for(const id of tools)if(!grattatori.some(g=>g.id===id))grattatori.push(makeGrattatore(id));
  const missing=CARD_TYPES.filter(t=>!p.scratchCards.some(c=>c.id===t.id));
  return {...refreshTools(p,grattatori),items:[...p.items,...items.filter(id=>!p.items.includes(id))],
    relics:[...p.relics,...relics.filter(r=>!p.relics.some(g=>g.id===r.id))],
    tokens:{...p.tokens,pouch:ids.slice(),pouchSize:ids.length,counters:{...p.tokens.counters,lockNodes:0}},
    scratchCards:[...p.scratchCards,...missing.map(t=>({...generateCard(t.id,fortune),paid:t.cost,owned:true}))]};
}

export function stockGod(p){
  return refillGod({...p,scratchCards:[],godMode:true,
    collectorAlbum:[CARD_TYPES[0].id,CARD_TYPES[4].id],
    grattedCards:[0,1,1,2,3,6,13].map((n,i)=>ticketHistory(CARD_TYPES[n],[1,0,6,0,12,0,0][i])),hasVIP:true,money:1_000_000,goldStamps:3,goldRedeemed:2,
    skills:["ambidestri"],knownRecipes:recipes.map(r=>r.id),fortune,fortuneTurns:999,
    fortuneEffects:[{amount:fortune,turns:999,source:"God Mode"}],
    nails:[...p.nails,{...p.nails[0],state:"piede",hand:"piede"},...p.nails.map(n=>({...n,hand:"sx"}))]});
}

// Keep ordinary prize calculations and card rules, including losing tickets.
export function guardGod(p,next){
  if(!p?.godMode || !next || p===next)return next;
  const nails=next.nails===p.nails?p.nails:next.nails.map((n,i)=>{
    const damaged=["morta","marcia","sanguinante","graffiata"].includes(n.state);
    return damaged?p.nails[i]:n.scratchCount?{...n,scratchCount:0}:n;
  });
  return {...next,nails,money:Math.max(p.money,next.money),goldStamps:3,goldRedeemed:Math.max(2,next.goldRedeemed||0),
    fortune:Math.max(fortune,next.fortune||0)};
}
