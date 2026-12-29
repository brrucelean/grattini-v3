import {printPower,guardPrice} from "./duelPrint.js";
import { EFFECT_DAMAGE } from "../data/combat.js";
import { roll, pick } from "./random.js";

// Il simbolo sul dorso decide se si para. La cura di Adrenalina è un extra,
// mai un incasso e mai un sostituto della difesa.
export function resolvePlayerCell(c, {damaged=false, loot=0}={}) {
  if(c.category==="DIFESA"){
    if(c.effect==="fortress"){
      const cost=Math.min(loot,guardPrice(c));
      return {guard:true,loot:-cost,log:cost ? "Fortezza, −€"+cost+" dal bottino." : guardPrice(c) ? "Fortezza, bottino vuoto." : "Fortezza Holo · blocco gratuito."};
    }
    const heals=c.effect==="adrenaline" && damaged ? 1 : 0;
    return {block:true,heals,log:heals ? "Adrenalina, un’unghia torna sana. Sei in guardia." : c.name.replace("!","")+", sei in guardia."};
  }
  const scale=n=>printPower(n,c.edition);
  const val = scale(c.value || 0);
  switch (c.effect) {
    case "lightDamage":
      return { dmg: scale(EFFECT_DAMAGE.lightDamage), log: null };
    case "damageNail":
      return { dmg: scale(EFFECT_DAMAGE.damageNail), log: null };
    case "berserk":
      return { dmg: scale(EFFECT_DAMAGE.berserk), self: 1, log: "Berserk: ti rovini un'unghia." };
    case "stealMoney": {
      const dmg = scale(EFFECT_DAMAGE.stealMoney);
      return { dmg, loot: val, log: `Gli rubi €${val}.` };
    }
    // All-in è una carta PREMIO (DENARO): niente danni, quindi niente tempismo né combo botte
    case "allIn":
      return { loot: val, enemyShield: c.cost || 0, log: `All-in: +€${val}, ma lui alza lo scudo di ${c.cost || 0}.` };
    case "money":
      return { loot: val, log: `Premio: +€${val}.` };
    case "gamble": {
      const cost=Math.min(loot,c.cost || 0);
      return roll(0.5)
        ? { loot: val, log: `Schedina vincente: +€${val}.` }
        : { loot: -cost, log: cost ? `Schedina persa: −€${cost}.` : "Schedina persa. Bottino vuoto." };
    }
    case "freeCard": {
      const prize = scale(pick([0, 0, 8, 12, 20]));
      return prize > 0
        ? { loot: prize, log: `Grattino: +€${prize}.` }
        : { log: "Grattino: niente." };
    }
    default:
      return { log: `${c.name}` };
  }
}


// La parata vale per lo scambio corrente, anche contro un furto.
// Il quarto attacco extra del Napoletano non ha una carta in risposta.
export function defenseAgainst(action,enemy,glove=false){
  if(enemy?.category!=="COMBATTIMENTO")return null;
  if(action.guard)return "guard";
  if(action.block)return glove?"perfect":"timed";
  return null;
}
