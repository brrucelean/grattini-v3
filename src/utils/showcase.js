import {ITEM_DEFS,GRATTATORE_DEFS,makeGrattatore,RELIC_DEFS} from "../data/items.js";
import {TOKENS} from "../data/tokens.js";
import {CARD_TYPES} from "../data/cards.js";
import {generateCard} from "./card.js";

// Solo per il file Scenario. I dati della collezione personale restano separati.
export function stockShowcase(p) {
  const pouch=Object.keys(TOKENS).slice(0,10);
  return {...p,fever:5,feverProfit:true,petals:3,money:1250,hasVIP:true,goldStamps:3,goldRedeemed:2,skills:["ambidestri"],
    tokens:{...p.tokens,pouch,pouchSize:10,equipped:pouch[0]},
    items:Object.keys(ITEM_DEFS).filter(id=>id!=="sigarettaErba").slice(0,8),grattatori:Object.keys(GRATTATORE_DEFS).filter(id=>id!=="ditale").map(makeGrattatore),
    relics:["cornetto","manekiNeko"].map(id=>({id,...RELIC_DEFS[id]})),
    nails:[...p.nails.map((n,i)=>({...n,state:["sana","graffiata","sanguinante","marcia","sana"][i]})),
      {...p.nails[0],state:"piede",hand:"piede"},...p.nails.map(n=>({...n,hand:"sx"}))],
    scratchCards:CARD_TYPES.map(c=>({...generateCard(c.id),paid:c.cost,owned:true}))};
}
