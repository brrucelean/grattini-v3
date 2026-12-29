import {EFFECT_DAMAGE} from "../data/combat.js";

// 2 × 40 + 4 × 100 + 2 × 130 + 1 × 160 = 900 per nove carte.
// L'edizione segue la carta. I bonus di tattica e i costi non si moltiplicano.
export const EDITIONS = {
  consunta:{name:"Consunta",power:40,fortress:15},
  carta:  {name:"Comune · Carta",power:100,fortress:10},
  lamina: {name:"Rara · Lamina", power:130, fortress:5},
  holo:   {name:"Speciale · Holo",power:160,fortress:0},
};
export const printPower=(base,edition)=>Math.round(base*(EDITIONS[edition]?.power??100)/100);
export const printFactor=edition=>"×"+String((EDITIONS[edition]?.power??100)/100).replace(".",",");
export const guardPrice=cell=>EDITIONS[cell.edition]?.fortress ?? cell.cost ?? 0;

// Solo dopo la grattata. La stessa aritmetica alimenta il risultato e la cassa.
export function revealedPrint(cell) {
  const scale=n=>printPower(n,cell.edition);
  const dmg=scale(EFFECT_DAMAGE[cell.effect]||0);
  const value=scale(cell.value||0);
  let name=cell.name,desc=cell.desc;
  switch(cell.effect){
    case "lightDamage": case "damageNail": desc=dmg+" danni";break;
    case "stealMoney": desc=dmg+" danni e €"+value;break;
    case "berserk": desc=dmg+" danni, −1 all’unghia";break;
    case "money": name="+€"+value;desc="Nel bottino";break;
    case "allIn": desc="+€"+value+", lui ha +"+cell.cost+" scudo";break;
    case "gamble": desc="+€"+value+" o −€"+cell.cost;break;
    case "freeCard": desc="Da €0 a €"+scale(20);break;
    case "fortress": desc=guardPrice(cell)?"Blocco sicuro, fino a €"+guardPrice(cell):"Blocco sicuro gratis";break;
  }
  return {name,desc};
}
