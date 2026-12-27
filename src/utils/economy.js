import { expectedCredit } from "./banco13.js";
import { CARD_BALANCE, CARD_RANKS, CARD_TYPES, CARD_VAL_MAP, SETTE_BANCO, SETTE_AMOUNTS, setteEMezzoPrize } from "../data/cards.js";
import { PLAYER_COMBAT_CELLS } from "../data/combat.js";

const TARGET_DRIVEN = new Set(["collect", "labirinto", "combina", "tesoro"]);

// Sette e Mezzo, conto esatto su tutte le mani possibili (niente simulazione).
// `strategy`: "best" = rischia solo quando conviene, "stop" = si ferma appena
// supera il Banco, "all" = gratta sempre tutto. `nailCost` = quanto vale in
// euro lo stato d'unghia che si perde sballando.
export function setteEMezzoOdds(strategy = "best", nailCost = 0.3) {
  const values = CARD_RANKS.map(r => CARD_VAL_MAP[r]);
  const bancos = values.flatMap(a => values.map(b => a + b)).filter(t => t >= SETTE_BANCO.min && t <= SETTE_BANCO.max);
  const total = { payout: 0, win: 0, bust: 0, worth: 0, choices: 0, risks: 0 };
  // Il giocatore può leggere il premio prima della prima carta.
  const weight=SETTE_AMOUNTS.reduce((sum,a)=>sum+a.w,0);
  for(const {type:base,w} of SETTE_AMOUNTS){
    const cache = new Map();
    const play = (banco, sum, left) => {
      const key = `${banco}|${sum}|${left}`;
      if (cache.has(key)) return cache.get(key);
      const ahead = sum > banco;
      const prize = !ahead ? 0 : setteEMezzoPrize(sum,banco,base);
      let result = { payout: prize, win: ahead ? 1 : 0, bust: 0, worth: prize, choices: 0, risks: 0 };
      if (left > 0 && sum < 7.5) {
        const next = { payout: 0, win: 0, bust: 0, worth: 0, choices: 0, risks: 0 };
        for (const v of values) {
          const r = sum + v > 7.5 ? { bust: 1, worth: -nailCost } : play(banco, sum + v, left - 1);
          for (const k in r) next[k] += r[k] / values.length;
        }
        const goOn = !ahead || strategy === "all" || (strategy === "best" && next.worth > result.worth + 1e-9);
        if (goOn) result = next;
        if (ahead) result = { ...result, choices: result.choices + 1, risks: result.risks + (goOn ? 1 : 0) };
      }
      cache.set(key, result);
      return result;
    };
    for (const banco of bancos) {
      const r = play(banco, 0, 4);
      for (const k in total) total[k] += r[k]*w / (weight*bancos.length);
    }
  }
  return total;
}

// Ritorno economico conservativo: i jolly di consolazione non sono contati,
// mentre i malus in denaro vengono sottratti. I minigiochi, che dipendono
// dalla strategia umana, usano il target verificato dalle loro simulazioni.
export function configuredTicketRtp(type, balance = CARD_BALANCE[type.id]) {
  if (!type || !balance || !type.cost) return 0;
  if (type.mechanic === "setteemezzo") return setteEMezzoOdds().payout / type.cost;
  if (type.mechanic === "banco13") return expectedCredit(balance.winChance) / type.cost;
  if (TARGET_DRIVEN.has(type.mechanic)) return 1 + balance.evTarget;
  const meanPrize = balance.prizeMin+(balance.prizeMax-balance.prizeMin)*(balance.maxChance??.5);
  const band=balance.extraBand;
  let payout = (balance.winChance-(band?.chance||0))*meanPrize+(band?band.chance*band.prize:0);
  if (type.mechanic === "ruota") {
    payout += (1 - balance.winChance) * 0.30 * Math.round(type.cost * 1.3);
  }
  if (type.malus?.type === "payExtra") {
    payout -= (1 - balance.winChance) * type.malus.amount;
  }
  return payout / type.cost;
}

export function ticketEconomyRows() {
  return CARD_TYPES.map(type => ({
    id: type.id,
    tier: CARD_BALANCE[type.id]?.tier || type.tier,
    cost: type.cost,
    rtp: configuredTicketRtp(type),
  }));
}

function moneyValue(cell) {
  switch (cell.effect) {
    case "money": case "stealMoney": case "allIn": return cell.value || 0;
    case "fortress": return -(cell.cost || 0);
    case "gamble": return ((cell.value || 0) - (cell.cost || 0)) / 2;
    case "freeCard": return 8; // media del pool [0, 0, 8, 12, 20]
    default: return 0;
  }
}

// EV monetario di una carta rivelata in combattimento, usando esattamente le
// probabilita' di generateCombatCell (categorie equiprobabili e tradeoff con
// probabilita' propria). Non valuta danni/cure: misura soltanto quanti euro
// stampa la lotta, il confronto richiesto da P-12.
export function expectedCombatLootPerReveal() {
  const categories = Object.values(PLAYER_COMBAT_CELLS);
  const total = categories.reduce((sum, pool) => {
    const specials = pool.filter(c => c.tradeoff);
    const base = pool.filter(c => !c.tradeoff);
    const specialP = specials.reduce((p, c) => p + (c.tradeoffChance ?? 0.14), 0);
    const specialEv = specials.reduce((ev, c) => ev + (c.tradeoffChance ?? 0.14) * moneyValue(c), 0);
    const baseEv = base.reduce((ev, c) => ev + moneyValue(c), 0) / base.length;
    return sum + specialEv + Math.max(0, 1 - specialP) * baseEv;
  }, 0);
  return total / categories.length;
}
