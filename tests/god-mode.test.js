import test from "node:test";
import assert from "node:assert/strict";
import {stockGod,guardGod,refillGod} from "../src/utils/godMode.js";
import {createTokenState} from "../src/utils/tokens.js";
import {goldFactor} from "../src/utils/gold.js";
import {ITEM_DEFS,GRATTATORE_DEFS,RELIC_DEFS,makeGrattatore} from "../src/data/items.js";
import {TOKENS} from "../src/data/tokens.js";
import {CARD_TYPES} from "../src/data/cards.js";
const start=()=>({tokens:createTokenState(),items:[],grattatori:[makeGrattatore("bottone")],relics:[],
  scratchCards:CARD_TYPES.slice(0,3).map(c=>({...c,owned:false})),nails:Array.from({length:5},()=>({state:"sana",scratchCount:0}))});
test("God Mode · un esemplare di ogni tipo, senza i tre biglietti in prestito",()=>{
  const p=stockGod(start());
  assert.deepEqual(p.scratchCards.filter(c=>c.owned).map(c=>c.id),CARD_TYPES.map(c=>c.id));
  assert.deepEqual(p.items,Object.keys(ITEM_DEFS));
  assert.deepEqual(p.relics.map(r=>r.id),Object.keys(RELIC_DEFS));
  assert.deepEqual(p.grattatori.map(g=>g.id).sort(),Object.keys(GRATTATORE_DEFS).sort());
  assert.deepEqual(p.tokens.pouch,Object.keys(TOKENS));
  assert.equal(p.nails.length,11);
  assert.equal(p.money,1000000);
  assert.equal(goldFactor(p),8);
});
test("God Mode · niente perdita di denaro o unghie, restano gli incassi e i trattamenti",()=>{
  const p=stockGod(start());
  const loss=guardGod(p,{...p,money:0,goldStamps:0,nails:p.nails.map(n=>({...n,state:"morta"}))});
  assert.deepEqual(loss.nails,p.nails);
  assert.equal(loss.money,p.money);
  assert.equal(goldFactor(loss),8);
  const win=guardGod(p,{...p,money:p.money+37.5,nails:p.nails.map(n=>({...n,smalto:3}))});
  assert.equal(win.money,1000037.5);
  assert.equal(win.nails[0].smalto,3);
  const normal=start(),next={...normal,money:0};
  assert.equal(guardGod(normal,next),next);
  assert.equal(refillGod(normal),normal);
});
test("God Mode · rifornimento senza doppioni, ordine e pedina selezionata intatti",()=>{
  const p=stockGod(start()),tokens={...p.tokens,equipped:p.tokens.pouch.at(-1)};
  const q=refillGod({...p,tokens,scratchCards:p.scratchCards.slice(1),items:[],grattatori:[]});
  assert.equal(q.scratchCards[0],p.scratchCards[1]);
  assert.equal(q.tokens.equipped,tokens.equipped);
  assert.equal(q.scratchCards.length,p.scratchCards.length);
  assert.equal(q.items.length,p.items.length);
  assert.equal(q.grattatori.length,p.grattatori.length);
  assert.deepEqual(refillGod(q),q);
});
