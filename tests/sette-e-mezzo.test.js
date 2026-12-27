import test from "node:test";
import assert from "node:assert/strict";

import { SETTE_BANCO, SETTE_PRIZES, CARD_RANKS } from "../src/data/cards.js";
import { generateCard, setteEMezzoPrize } from "../src/utils/card.js";
import { setteEMezzoOdds } from "../src/utils/economy.js";

const RUNS = 20000;
const deal = (...args) => Array.from({ length: RUNS }, () => generateCard("setteEMezzo", ...args));

// Gratta finché non supera il Banco, poi si ferma; `all` gratta tutto.
function play(card, all = false) {
  let sum = 0;
  for (const c of card.cells) {
    if (sum === 7.5 || (!all && sum > card.bancoTotal)) break;
    sum += c.value;
    if (sum > 7.5) return { prize: 0, bust: true };
  }
  return { prize: sum > card.bancoTotal ? setteEMezzoPrize(sum,card.bancoTotal,card.baseAward) : 0, bust: false };
}
const rate = (cards, f) => cards.filter(f).length / cards.length;

test("Sette e Mezzo: superato il Banco si può ancora sballare", () => {
  const ahead = deal().map(card => {
    let sum = 0;
    for (let i = 0; i < 3; i++) {
      sum += card.cells[i].value;
      if (sum >= 7.5) return null;
      if (sum > card.bancoTotal) return sum + card.cells[i + 1].value > 7.5;
    }
    return null;
  }).filter(v => v !== null);
  const bust = ahead.filter(Boolean).length / ahead.length;
  assert.ok(bust > 0.4 && bust < 0.8, `sballi da avanti: ${bust}`);
});

test("Sette e Mezzo: il Banco è sempre battibile e nessuna carta tradisce l'esito", () => {
  const cards = deal();
  assert.ok(cards.every(c => c.bancoTotal >= SETTE_BANCO.min && c.bancoTotal <= SETTE_BANCO.max));
  for (const rank of CARD_RANKS) {
    const p = rate(cards, c => c.cells[0].rank === rank);
    assert.ok(Math.abs(p - 0.1) < 0.015, `${rank}: ${p}`);
  }
});

test("Sette e Mezzo: il premio variabile favorisce la sosta e conserva mani da rischiare", () => {
  const best = setteEMezzoOdds("best"), stop = setteEMezzoOdds("stop"), all = setteEMezzoOdds("all");
  assert.ok(best.payout >= 1.22 && best.payout <= 1.24, `rende ${best.payout}`);
  assert.ok(best.worth > stop.worth && best.worth > all.worth);
  const risk = best.risks / best.choices;
  assert.ok(risk > 0.13 && risk < 0.16, `conviene rischiare ${risk}`);
});

test("Sette e Mezzo: il conto esatto coincide con le mani distribuite", () => {
  const cards = deal();
  for (const [name, all] of [["stop", false], ["all", true]]) {
    const odds = setteEMezzoOdds(name), got = cards.map(c => play(c, all));
    assert.ok(Math.abs(got.reduce((a,r)=>a+r.prize,0)/cards.length - odds.payout)<.065, name);
    assert.ok(Math.abs(rate(got, r => r.prize > 0) - odds.win) < 0.02, name);
    assert.ok(Math.abs(rate(got, r => r.bust) - odds.bust) < 0.02, name);
  }
});

test("Sette e Mezzo: la vincita garantita fa 7½ in qualunque ordine", () => {
  for (const card of deal(0, 0, true)) {
    assert.equal(card.cells.reduce((s, c) => s + c.value, 0), 7.5);
    assert.ok(card.sureWin && card.isWinner && card.prize === SETTE_PRIZES.exact);
  }
});

test("Sette e Mezzo: la Fortuna aiuta di circa 6 punti per livello", () => {
  const win = (f) => rate(deal(f), c => play(c).prize > 0);
  const base = win(0);
  assert.ok(win(2) > base + 0.05);
  assert.ok(win(5) > win(2) + 0.08);
});

test("Due carte bastano. Il premio coperto si può alzare ma mai abbassare",()=>{
  const counts=new Map();
  for(const {baseAward} of deal()) counts.set(baseAward,(counts.get(baseAward)||0)+1);
  assert.deepEqual([...counts.keys()].sort(),[1,2,3,5]);
  for(const [amount,rate] of [[1,.45],[2,.4],[3,.12],[5,.03]]){
    assert.ok(Math.abs(counts.get(amount)/RUNS-rate)<.02);
    assert.equal(setteEMezzoPrize(3+4,4.5,amount),amount);
    assert.equal(setteEMezzoPrize(3+4,6.5,amount),Math.max(2,amount));
    assert.equal(setteEMezzoPrize(7+.5,7,amount),6);
    assert.equal(setteEMezzoPrize(4+3,7,amount),0);
    assert.equal(setteEMezzoPrize(4+4,6,amount),0);
  }
});
