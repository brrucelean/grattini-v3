import {roundMoney} from "./money.js";

// Un solo giro di aiuto per chi parte sotto il costo di Miliardario + Bullone.
// L'idoneità si fissa all'uscita dall'intro, mai in base alle spese successive.
const LIMITS = {fortunaFlash:2, setteEMezzo:2, portaFortuna:5};
export function leaveCounter(p, prize, voucher=false) {
  if (p.carmeloDone) return p;
  const money = roundMoney(p.money + prize);
  return {...p, money, scratchCards:[], carmeloDone:true,
    carmeloCredit: voucher && !p.godMode ? 5 : 0,
    cinquino: !p.godMode && money < 33 && (voucher || prize>0)};
}

export function counterQuote(p,id,price,biome) {
  const north = biome===0 && !p.godMode;
  const credit = north ? Math.min(price,p.carmeloCredit||0) : 0;
  return {cash:roundMoney(price-credit), credit, light:north && !!LIMITS[id]};
}

export function sprintLimit(player,card,biome) {
  return player?.cinquino && !player.godMode && biome===0 && card?.light
    ? LIMITS[card.id] || 0 : 0;
}
export function sprintReward(player,card,biome,opened) {
  const limit = sprintLimit(player,card,biome);
  return !limit ? 0 : opened>0 && opened<=limit ? 8 : 5;
}
