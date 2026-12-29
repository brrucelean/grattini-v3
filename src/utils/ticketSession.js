import { MAX_ITEMS } from "../data/theme.js";
import { fmtMoney, roundMoney } from "./money.js";

// Se muore il dito che stava grattando a mano libera, prima di proseguire
// con quello nuovo si può ancora decidere di proteggerlo. Un attrezzo
// usato resta impegnato fino al consumo, anche se il biglietto è perso.
export function canChangeScratchTool(choice, card, player) {
  if (!card || choice?.card !== card) return true;
  return !choice.settled && !choice.usedTool &&
    choice.nail !== player.activeNail && player.nails[choice.nail]?.state === "morta";
}

// Il premio è già maggiorato da ticketSettlement. Qui si calcolano solo
// le conseguenze della diretta, anche se il biglietto ha già riscosso una multa.
export function liveOutcome(player, base) {
  const followers=base>=20 ? 2 : 1;
  const clip=base>0 && player.items.length<MAX_ITEMS;
  const fee=base>0 ? 0 : roundMoney(Math.max(0,Math.min(player.money,10)));
  const text=base>0 ? (clip ? "Clip Virale nello zaino" : "Zaino pieno. Niente Clip Virale")
    : fee ? "Diretta −€"+fmtMoney(fee) : "Diretta · nessun addebito";
  return {followers,clip,fee,text};
}

export function creditLiveMinigame(player, base) {
  const {followers,clip,fee}=liveOutcome(player,base);
  return {
    ...player,
    money: roundMoney(player.money-fee),
    items: clip ? [...player.items, "clipVirale"] : player.items,
    streamerFollowers: (player.streamerFollowers || 0) + followers,
  };
}
