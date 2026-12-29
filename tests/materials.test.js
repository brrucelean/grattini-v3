import test from "node:test";
import assert from "node:assert/strict";
import {CARD_TYPES} from "../src/data/cards.js";
import {stock,dies} from "../src/components/stock.js";
import {dealDuelHand,swapDuelCards} from "../src/utils/combat.js";
import {pinLayout,onCanvas} from "../src/utils/trophyPins.js";
import {receiptKind} from "../src/utils/receipt.js";
import {generateMap} from "../src/utils/map.js";
import {LETTERE} from "../src/data/art.js";

test("Ogni serie conserva la propria lastra anche con uno sconto",()=>{
  assert.equal(new Set(CARD_TYPES.map(c=>stock(c).cut)).size,17);
  for(const card of CARD_TYPES){
    const material=stock(card);
    assert.deepEqual(stock({...card,cost:0}),material);
    if(card.id==="fortunaFlash")assert.equal(material.grade,"carta");
    else assert.ok(dies[material.cut]);
  }
});
for(const boss of [true,false])test((boss?"Boss":"Miniboss")+" · la stampa è solidale alla carta",()=>{
  let h=dealDuelHand([],[],boss);
  for(let n=0;n<24;n++){
    assert.deepEqual(h.map(c=>c.edition).sort(),["carta","carta","carta","carta","consunta","consunta","holo","lamina","lamina"]);
    const orig=h;
    h=swapDuelCards(h,[],1,5);
    assert.equal(h[5],orig[1]);assert.equal(h[1],orig[5]);
    for(let i=0;i<9;i+=3){
      const pre=h;
      h=dealDuelHand(h,[i,i+1,i+2],boss);
      assert.equal(h.filter(Boolean).length,i===6?9:6-i);
      for(let j=i+3;j<9;j++)assert.equal(h[j],pre[j]);
    }
  }
});
test("Da indici a spille libere, nessuno scambio o arrotondamento",()=>{
  const earned=[{id:"a"},{id:"b"},{id:"c"}];
  const saved=pinLayout(earned,{a:7,b:[51.17,53.79]});
  assert.deepEqual(saved.a,[58,54]);assert.deepEqual(saved.b,[51.17,53.79]);
  assert.deepEqual(pinLayout(earned,saved),saved);
  assert.deepEqual(onCanvas(101,63),[87,63]);
});
test("Premi in scelta, incassi reali, spese e duelli restano distinti",()=>{
  assert.equal(receiptKind({text:"Il Drago · Premio €12."}),"offer");
  assert.equal(receiptKind({text:"Tieni €12 da Il Drago."}),"win");
  assert.equal(receiptKind({text:"Comprato: Bottone (€5)."}),"spend");
  assert.equal(receiptKind({text:"Nessun premio."}),"lose");
  assert.equal(receiptKind({text:"Ladro · −12 vita.",kind:"attack"}),"attack");
  assert.equal(receiptKind({text:"Prima grattata · usura risparmiata."}),"bonus");
});
test("Busta rossa sempre associata ad Evento, mai a Carmelo",()=>{
  assert.equal(LETTERE.length,3);
  assert.doesNotMatch(JSON.stringify(LETTERE),/Carmelo/i);
  let letters=0;
  for(let i=0;i<80;i++)for(const n of generateMap(i%4).rows.flat()){
    assert.equal(n._isVecchio,undefined);
    if(n._sealedLetter){assert.equal(n.type,"evento");assert.ok(!n.secret);letters++}
  }
  assert.ok(letters>0);
});
