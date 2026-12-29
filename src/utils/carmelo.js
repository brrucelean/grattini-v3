import {roundMoney} from "./money.js";

const lightTickets = new Set(["fortunaFlash","setteEMezzo","portaFortuna"]);
export function leaveCounter(p, prize, voucher=false) {
  if (p.carmeloDone) return p;
  const money = roundMoney(p.money + prize);
  return {...p, money, scratchCards:[], carmeloDone:true,
    carmeloCredit: voucher && !p.godMode ? 5 : 0};
}

export function counterQuote(p,id,price,biome) {
  const north = biome===0 && !p.godMode;
  const credit = north ? Math.min(price,p.carmeloCredit||0) : 0;
  return {cash:roundMoney(price-credit), credit, light:north && lightTickets.has(id)};
}
