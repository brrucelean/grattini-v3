import { MAX_ITEMS } from "../data/theme.js";
import { roundMoney } from "./money.js";

// Se muore il dito che stava grattando a mano libera, prima di proseguire
// con quello nuovo si può ancora decidere di proteggerlo. Un attrezzo
// usato resta impegnato fino al consumo, anche se il biglietto è perso.
export function canChangeScratchTool(choice, card, player) {
  if (!card || choice?.card !== card) return true;
  return !choice.settled && !choice.usedTool &&
    choice.nail !== player.activeNail && player.nails[choice.nail]?.state === "morta";
}

// L'importo del minigioco include già il +50% della diretta (ticketSettlement).
// Come per gli altri biglietti, i follower dipendono dal premio base.
export function creditLiveMinigame(player, base) {
  return {
    ...player,
    money: base > 0 ? player.money : roundMoney(Math.max(0,player.money-10)),
    items: base > 0 && player.items.length < MAX_ITEMS ? [...player.items, "clipVirale"] : player.items,
    streamerFollowers: (player.streamerFollowers || 0) + (base >= 20 ? 2 : 1),
  };
}
