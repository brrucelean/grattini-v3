import { test } from "node:test";
import assert from "node:assert/strict";
import { displayStock, shelfPage } from "../src/components/shop/shelves.js";

test("Banco: ogni riferimento appare una volta e rimane raggiungibile", () => {
  for (let count=1; count<=20; count++) {
    for(let capacity=3; capacity<=6; capacity++) {
      const items=Array.from({length:count}, (_,i)=>i);
      const pages=Array.from({length:Math.ceil(count/capacity)}, (_,i)=>shelfPage(items,capacity,i));
      assert.deepEqual(pages.flatMap(p=>p.shown),items);
      assert.ok(pages.every(p=>p.shown.length<=capacity));
      if (count>1) assert.ok(pages.at(-1).shown.length>1);
      assert.deepEqual(shelfPage(items,capacity,99),pages.at(-1));
    }
  }
});

test("Tabaccaio: reparto giusto per i VIP, nessun duplicato con la promo del quartiere", () => {
  const cards=[{card:{id:"mappaTesor0"}}], vipCards=[{...cards[0],rarity:"VIP"}];
  const vipItems=[{id:"gettoneLavaggio",isGrattatore:true},{id:"sieroRicrescita",isGrattatore:false}];
  const stock=displayStock({cards,vipCards,grattatori:[{}],consumabili:[{},{},{},{}],vipItems});
  assert.deepEqual(stock.tickets,vipCards);
  assert.equal(stock.tools.at(-1),vipItems[0]);
  assert.equal(stock.goods.at(-1),vipItems[1]);
  assert.deepEqual([stock.toolSize,stock.goodsSize],[2,5]);
});
