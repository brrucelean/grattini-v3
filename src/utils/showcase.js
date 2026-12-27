import {ALL_IMPLANTS_META,ITEM_DEFS,GRATTATORE_DEFS,makeGrattatore,RELIC_DEFS} from "../data/items.js";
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

// Vetrina su richiesta. Nessuna modifica alle mani delle partite normali.
export function showManicure(player){
  const kinds=["plastica","oro","ferro","kawaii","sacra",null,"neonato","marcione","baddie","polliceVerde","unghiaNera"];
  const nails=player.nails.map((n,i)=>{
    const k=kinds[i];
    if(!k)return n;
    const mod=ALL_IMPLANTS_META.find(a=>a.id===k);
    return {...n,state:mod?"sana":k,implant:mod?.id||null,implantUses:mod?.uses||0,scratchCount:0,smalto:k==="kawaii"?3:0,cremaHP:k==="kawaii"?3:0};
  });
  return {...player,nails,activeNail:1,equippedGrattatore:null};
}
