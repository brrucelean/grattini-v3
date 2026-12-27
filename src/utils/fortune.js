import {viceFortune} from "./vices.js";
import { hasRelic } from "./hasRelic.js";
import { fortuneModifier } from "./tokens.js";

// fortune e fortuneTurns sono il saldo prima di pedine/reliquie e la durata
// massima residua. Le scadenze vere restano separate, anche tra due sigarette.
const smokePenalty = p => p.tumore ? -5 : 0;
const inNode = p => !!p.tokens?.snapshot;
const effects = p => {
  if (p.fortuneEffects) return p.fortuneEffects;
  // I vecchi salvataggi non distinguevano i bonus dal malus di 9999 tappe.
  const amount = (p.fortune || 0) - smokePenalty(p);
  return amount && p.fortuneTurns > 0 && p.fortuneTurns < 9999
    ? [{ amount, turns: p.fortuneTurns, source: "Fortuna" }] : [];
};

function withEffects(p, active) {
  return {
    ...p, fortuneEffects: active,
    fortune: active.reduce((sum, e) => sum + e.amount, smokePenalty(p)),
    fortuneTurns: active.reduce((max, e) => Math.max(max, e.turns), 0),
  };
}

export function addFortune(p, amount, turns, source = "Evento") {
  if (!amount || !(turns > 0)) return p;
  return withEffects(p, [...effects(p), { amount, turns, source, fresh: inNode(p) }]);
}

export const effectiveFortuneOf = p => {
  const value = (p?.fortune || 0) + viceFortune(p) + (p?.tokens ? fortuneModifier(p.tokens) : 0);
  return hasRelic(p, "minFortune1") ? Math.max(1, value) : value;
};

// La tappa in cui ricevi il bonus non consuma la prima tappa promessa.
// Anche il rischio della multa ha un suo orologio, indipendente dal Vortice.
export function finishFortuneNode(p) {
  const active = effects(p).map(e => ({
    ...e, fresh: false, turns: e.turns - (e.fresh ? 0 : 1),
  })).filter(e => e.turns > 0);
  const ticks = Math.max(0, (p.giornalettoTicks || 0) - (p.giornalettoFresh ? 0 : 1));
  return withEffects({
    ...p, giornalettoTicks: ticks, giornalettoRead: ticks > 0, giornalettoFresh: false,
  }, active);
}

export function readMagazine(p) {
  return addFortune({
    ...p, giornalettoRead: true, giornalettoTicks: 6, giornalettoFresh: inNode(p),
  }, 3, 6, "Giornaletto");
}

export const hasFortuneBonus = p => effects(p).some(e => e.amount > 0);

export function doubleFortune(p) {
  return withEffects(p, effects(p).map(e =>
    e.amount > 0 ? { ...e, turns: e.turns * 2, fresh: inNode(p) } : e
  ));
}

// Il sogno può togliere un punto di un bonus, mai cancellare il malus del fumo.
export function loseFortunePoint(p) {
  const active = effects(p);
  const idx = active.findIndex(e => e.amount > 0);
  if (idx < 0) return p;
  return withEffects(p, active.map((e, i) => i === idx ? {...e, amount: e.amount - 1} : e)
    .filter(e => e.amount !== 0));
}

export function smokePreview(p, itemType) {
  const weed = itemType === "sigarettaErba";
  const count = (p.smokesTotal || 0) + 1;
  const fifth = count >= 5 && !p.tumore;
  const remaining = (weed ? p.erbaTicks : p.sigarettaTicks) || 0;
  const ticks = remaining + (weed ? 4 : 3);
  return { weed, count, fifth, ticks, overlap:remaining>0, bonus: fifth ? 0 : weed ? 2 : 1 };
}

export function applySmoke(p, itemType) {
  const { weed, count, fifth, ticks, bonus } = smokePreview(p, itemType);
  const next = {
    ...p, smokesTotal: count, tumore: fifth || !!p.tumore,
    [weed ? "erbaTicks" : "sigarettaTicks"]: ticks,
  };
  return fifth ? withEffects(next, effects(p))
    : addFortune(next, bonus, 4, weed ? "Canna" : "Sigaretta");
}
