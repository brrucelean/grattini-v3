import test from "node:test";
import assert from "node:assert/strict";
import {
  addFortune, applySmoke, doubleFortune, effectiveFortuneOf, finishFortuneNode,
  loseFortunePoint, readMagazine, smokePreview,
} from "../src/utils/fortune.js";
import { createTokenState } from "../src/utils/tokens.js";
import { generateCard } from "../src/utils/card.js";
import { getStatusChips } from "../src/components/shell/statusChips.js";

const start = { items: [], fortune: 0, fortuneTurns: 0, tokens: createTokenState() };
const during = { ...start, tokens: { ...start.tokens, snapshot: { row: 1 } } };
function after(p, count) {
  while (count-- > 0) p = finishFortuneNode(p);
  return p;
}

test("un sogno da una tappa resta disponibile fino all'uscita dalla prossima", () => {
  const reward = addFortune(during, 2, 1, "Sogno");
  assert.equal(after(reward, 1).fortune, 2);
  assert.equal(after(reward, 2).fortune, 0);
  assert.equal(after(addFortune(start, 2, 1), 1).fortune, 0);
});

test("giornaletto, fumo e Vortice mantengono scadenze separate", () => {
  const p = readMagazine(applySmoke(start, "sigaretta"));
  assert.equal(p.fortune, 4);
  assert.equal(after(p, 4).fortune, 3);
  assert.equal(after(p, 5).giornalettoRead, true);
  assert.equal(after(p, 6).giornalettoRead, false);
  assert.equal(after(p, 6).fortune, 0);
  const extended = after(doubleFortune(p), 6);
  assert.equal(extended.giornalettoRead, false);
  assert.equal(extended.fortune, 4);
  const mid = finishFortuneNode(readMagazine(during));
  assert.equal(mid.giornalettoTicks, 6);
  assert.equal(after(mid, 6).fortune, 0);
});

test("fumate aggregate, un solo −5 permanente, scadenze indipendenti e Cornetto", () => {
  let p = applySmoke(start, "sigaretta");
  p = applySmoke(after(p, 2), "sigaretta");
  assert.equal(p.sigarettaTicks, 6);
  assert.equal(after(p, 2).fortune, 1);
  p = applySmoke(applySmoke(p, "sigarettaErba"), "sigaretta");
  const next = smokePreview(p, "sigarettaErba");
  assert.ok(next.fifth);
  assert.equal(next.ticks, 8);
  assert.equal(next.bonus, 0);
  const fifth = applySmoke(p, "sigarettaErba");
  assert.equal(fifth.fortune, p.fortune - 5);
  assert.equal(fifth.fortuneTurns, 4);
  assert.equal(fifth.erbaTicks, 8);
  const sixth = applySmoke(fifth, "sigaretta");
  assert.equal(sixth.fortune, fifth.fortune + 1);
  const done = after(readMagazine(sixth), 6);
  assert.equal(done.fortuneTurns, 0);
  assert.equal(loseFortunePoint(done).fortune, -5);
  assert.equal(effectiveFortuneOf(done), -5);
  const protectedPlayer = {...done, relics: [{effect: "minFortune1"}]};
  assert.equal(effectiveFortuneOf(protectedPlayer), 1);
  const hud = getStatusChips(protectedPlayer);
  assert.equal(hud.find(c => c.key === "fortuna").label, "+1");
  assert.match(hud.find(c => c.key === "fumo").tip, /−5/);
});

test("una pedina può azzerare il bonus senza ripristinare quello di base", () => {
  const p = addFortune(start, 1, 3);
  const tokens = {...p.tokens, counters: {...p.tokens.counters, aura: { amount: -1 }}};
  assert.equal(effectiveFortuneOf({...p, tokens}), 0);
});

// Controlla solo il tiro alla stampa. Le estrazioni successive continuano
// con un seme fisso, compresi i sorteggi che rifiutano i doppioni.
function print(draw, ...args) {
  const previous = Math.random;
  let seed = 41;
  Math.random = () => {
    Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2**32);
    return draw;
  };
  try { return generateCard(...args); } finally { Math.random = previous; }
}

test("il malus alla stampa riduce le vincite, lascia un margine e rispetta forceWin", () => {
  assert.ok(print(.21, "fortunaFlash", 0).isWinner);
  assert.equal(print(.21, "fortunaFlash", -5).isWinner, false);
  assert.ok(print(.02, "maledetto", -5).isWinner);
  assert.ok(print(.91, "fortunaFlash", -5, 0, true).isWinner);
});

test("la Fortuna si prende il merito solo se ha cambiato l'esito del singolo tiro", () => {
  const lucky = print(.38, "fortunaFlash", 2, .03);
  assert.ok(lucky.isWinner && lucky.fortuneHelped);
  assert.equal(print(.38, "fortunaFlash", 0, .03).isWinner, false);
  assert.equal(print(.38, "fortunaFlash", 2, .08).fortuneHelped, false);
  assert.equal(print(.38, "fortunaFlash", 2, 0, true).fortuneHelped, false);
  for (const id of ["setteEMezzo","miliardario","ruota","tredici","fintoMilionario","boccaDrago","labirinto","grattaCombina","mappaTesor0"]) {
    assert.ok(!print(.38, id, 5).fortuneHelped, id);
  }
});
