import test from "node:test";
import assert from "node:assert/strict";
import { scratchNail, degradeNailObj } from "../src/utils/nail.js";
import { isToe, wearLimit, ticketWear, remainingWear, FIXED_WEAR } from "../src/utils/wear.js";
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

test("Un solo alluce anche da ferito, curato o morto. Usura tripla solo nella soglia", () => {
  for (const state of ["piede","sana","kawaii","graffiata","sanguinante","marcia","morta"]) {
    const n={hand:"piede",state};
    assert.ok([n].some(isToe));
    assert.equal(wearLimit(n,4),12);
    assert.equal(remainingWear(n,4),state==="morta"?0:12);
  }
  assert.equal(isToe({hand:"sx",state:"sana"}),false);
  assert.equal(wearLimit({state:"sana"},4),4);
});

test("L’alluce regge 12, 9 o 6 grattate e la previsione coincide con il consumo", () => {
  for (const limit of [ticketWear(1),FIXED_WEAR,ticketWear(4),ticketWear(4,true)]) {
    let n={hand:"piede",state:"piede",piedeUses:4};
    for (const stage of ["piede","graffiata","sanguinante","marcia"]) {
      for(let i=limit*3;i>0;i--){
        assert.equal(n.state,stage);
        assert.equal(remainingWear(n,limit),i);
        n=scratchNail(n,limit);
      }
    }
    assert.equal(n.state,"morta");
    assert.ok(isToe(n));
  }
});

test("Le trappole colpiscono subito, la crema assorbe l’usura e non c’è un secondo timer", () => {
  const toe={state:"piede",hand:"piede",scratchCount:11};
  assert.equal(degradeNailObj(toe).state,"graffiata");
  const protectedToe=scratchNail({...toe,cremaHP:1},4);
  assert.equal(protectedToe.cremaHP,0);
  assert.equal(protectedToe.state,"piede");
  assert.equal(remainingWear(protectedToe,4),12);
});

test("Il debito scompare dalla barra dopo la riscossione", () => {
  const debt=amount=>getStatusChips({items:[],nails:[],brokerLoan:amount}).find(c=>c.key==="brokerLoan");
  assert.deepEqual(BROKER_LOAN,{advance:50,due:80});
  assert.equal(debt(80).label,"Debito 80 €");
  assert.equal(debt(0),undefined);
});
