import test from "node:test";
import assert from "node:assert/strict";
import { ticketWear, remainingWear, FIXED_WEAR } from "../src/utils/wear.js";
import { BROKER_LOAN } from "../src/utils/shop.js";
import { getStatusChips } from "../src/components/shell/statusChips.js";

test("Soglie per rarità, usura accelerata e carte del duello", () => {
  const tiers = [1,2,3,4];
  assert.deepEqual(tiers.map(t=>ticketWear(t)), [4,4,3,2]);
  assert.deepEqual(tiers.map(t=>ticketWear(t,true)), [3,3,2,1]);
  assert.equal(FIXED_WEAR,3);
  assert.equal(ticketWear(undefined),4);
});

test("Il conteggio segue il dito passando da un biglietto al successivo", () => {
  const nail={state:"sana",scratchCount:2};
  assert.equal(remainingWear(nail,ticketWear(1)),2);
  assert.equal(remainingWear(nail,FIXED_WEAR),1);
  assert.equal(remainingWear(nail,ticketWear(4)),1);
  assert.equal(remainingWear(nail,ticketWear(4,true)),1);
  assert.equal(remainingWear({state:"morta"},4),0);
});

test("Il limite del piede si applica ai biglietti normali", () => {
  const foot={state:"piede",scratchCount:0,piedeUses:4};
  assert.equal(remainingWear(foot,4,true),1);
  assert.equal(remainingWear(foot,FIXED_WEAR),3);
});

test("Il debito scompare dalla barra dopo la riscossione", () => {
  const debt=amount=>getStatusChips({items:[],nails:[],brokerLoan:amount}).find(c=>c.key==="brokerLoan");
  assert.deepEqual(BROKER_LOAN,{advance:50,due:80});
  assert.equal(debt(80).label,"Debito 80 €");
  assert.equal(debt(0),undefined);
});
