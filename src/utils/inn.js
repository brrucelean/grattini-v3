import {hasRelic} from "./hasRelic.js";
import { NAIL_ORDER } from "../data/nails.js";
import { applyKawaii, isDamagedNail, healDamagedNails } from "./nail.js";
import { roundMoney } from "./money.js";
import { addFortune } from "./fortune.js";

// The desk, the receipt and the actual rest use the very same simulation.
export function restedNails(nails, room) {
  if (room.isFloor) {
    const healthy = NAIL_ORDER.indexOf("sana");
    return nails.map(n => {
      const i = NAIL_ORDER.indexOf(n.state);
      if (i <= 0 || i >= healthy) return n;
      return {...n, state: NAIL_ORDER[i+1], scratchCount: Math.floor((n.scratchCount || 0)/2)};
    });
  }
  if (room.kawaii) return nails.map(n => ({...applyKawaii(n), scratchCount:0}));
  let revives = room.heals - nails.filter(isDamagedNail).length;
  return healDamagedNails(nails, room.heals).map(n => {
    if (n.state !== "morta") return {...n, scratchCount:0};
    if (revives <= 0) return n;
    revives--;
    return {...n, state:"sana", scratchCount:0};
  });
}

export function restSummary(nails, room) {
  const after = restedNails(nails, room);
  const changes = after.filter((n,i) => n.state !== nails[i].state).length;
  const wear = after.some((n,i) => n.scratchCount < nails[i].scratchCount);
  const pearls = after.some((n,i) => n.kawaiiToe && !nails[i].kawaiiToe);
  const effects = [];
  if (changes) effects.push(changes + (changes === 1 ? " unghia migliora" : " unghie migliorano"));
  if (pearls) effects.push("perline sull’alluce");
  if (wear) effects.push(room.isFloor ? "usura ridotta" : "usura azzerata");
  return effects.join(" · ") || "Nessun cambiamento alle unghie";
}

export const dreamTurns=p=>hasRelic(p,"longDream")?4:2;

export function restPlayer(p, room, tuned = false) {
  if (p.money < room.cost) return p;
  const next = {...p, money:roundMoney(p.money - room.cost), nails:restedNails(p.nails,room),
    grattaMania:false, grattaManiaTurns:0, fever:0, feverProfit:false, maniaOffer:null, counterSign:null};
  return tuned ? addFortune(next, 1, dreamTurns(p), "Radio Sogno") : next;
}
