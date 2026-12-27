import test from "node:test";
import assert from "node:assert/strict";
import {ticketExtras,creditExtras} from "../src/utils/ticketExtras.js";
import {cutPlan} from "../src/utils/cut.js";
import {goldReadout,gainStamps,redeemGold} from "../src/utils/gold.js";
import {clearLostNailCoatings,degradeNailObj} from "../src/utils/nail.js";

test("Taglio vale anche con biglietto perdente, una sola volta, niente falsi, omaggi e rinunce",()=>{
  const p={fortune:0},card={paid:5};
  for(const amount of [0,20]){
    const q=creditExtras(p,ticketExtras(p,card,amount));
    assert.equal(q.bossCut,true);
    assert.ok(!ticketExtras(q,card,amount).bossCut);
    for(const delta of [{paid:4.99},{paid:0},{isContrabbando:true},{bluffCard:true}]){
      assert.ok(!ticketExtras(p,{...card,...delta},amount).bossCut);
    }
    for(const flag of ["intro","abandoned"])assert.ok(!ticketExtras(p,card,amount,{[flag]:true}).bossCut);
  }
});
test("Taglio conserva tutte le mosse, anche la quarta del Napoletano",()=>{
  for(const n of [3,4]){
    const plan=Object.freeze(Array.from({length:n},(_,i)=>({id:i})));
    const moved=cutPlan(plan);
    assert.equal(moved.at(-1),plan[0]);
    assert.deepEqual(moved.slice(0,-1),plan.slice(1));
  }
});
test("Oro · quarto timbro in riserva e nessun bonus dichiarato dopo l'incasso",()=>{
  const p={goldStamps:gainStamps({goldStamps:2},{type:"boss"})};
  const shown=goldReadout(p);
  assert.deepEqual([shown.ready,shown.reserve,shown.count,shown.factor],[true,1,3,2]);
  assert.doesNotMatch(shown.title,/4 su 3/);
  const next=goldReadout(redeemGold(p,23));
  assert.deepEqual([next.ready,next.reserve,next.count,next.factor],[false,0,1,4]);
  assert.doesNotMatch(next.title,/prossimo biglietto/i);
});
test("Smalto e crema si consumano separatamente e non sopravvivono allo strappo",()=>{
  const n={state:"kawaii",smalto:3,cremaHP:1};
  const first=degradeNailObj(n,1);
  assert.deepEqual([first.cremaHP,first.smalto],[0,3]);
  for(let i=1;i<=3;i++)assert.equal(degradeNailObj(first,i).smalto,3-i);
  const [clean,intact]=clearLostNailCoatings([{...n,state:"morta"},n]);
  assert.deepEqual([clean.smalto,clean.cremaHP],[0,0]);
  assert.equal(intact,n);
});
