import test from "node:test";
import assert from "node:assert/strict";
import {counterSignState,chooseMania,maniaFactor,maniaHits,finishMania,resetFever} from "../src/utils/mania.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {pactRows} from "../src/utils/lastReceipt.js";
import {redeemGold} from "../src/utils/gold.js";
import {collect,extraPolicies} from "../scripts/scelte-v11.mjs";
const player=(opts={})=>({nails:[{state:"sana"},{state:"graffiata",scratchCount:2}],activeNail:0,maniaOffer:0,goldStamps:2,goldRedeemed:2,...opts});
test("Serve un dito diverso, senza protezioni e in grado di sopravvivere",()=>{
  for(const n of [{state:"morta"},{state:"marcia"},{state:"unghiaNera"},{state:"piede"},{state:"sana",hand:"piede"},{state:"sana",implant:"oro"},{state:"sana",smalto:1},{state:"sana",cremaHP:1}]){
    const p=player({nails:[{state:"sana"},n]});
    for(const i of [0,1,-1,22,1.2]){
      assert.equal(counterSignState(p,i),null);
      assert.equal(chooseMania(p,true,i),p);
    }
  }
});
test("La firma paga una volta, conserva l’usura e completa la tessera prima del biglietto",()=>{
  const p=player(),q=chooseMania(p,true,1);
  assert.deepEqual(q.nails[1],{state:"sanguinante",scratchCount:2});
  assert.equal(p.nails[1].state,"graffiata");
  assert.equal(q.goldStamps,3);
  assert.equal(chooseMania(q,true,1),q);
  const win=ticketSettlement(10,"fortunaFlash",{player:q});
  assert.equal(win.total,320);
  assert.deepEqual(win.steps.map(s=>s.delta),[10,20,280]);
  assert.equal(redeemGold(q,win.total).goldStamps,0);
  assert.equal(redeemGold(q,0).goldStamps,3);
});
test("×4, ×6 e ×8 fanno 1, 2 e 3 danni alla chiusura. Anche a zero il patto lascia una traccia",()=>{
  for(let step=0;step<3;step++){
    const p=chooseMania(player({maniaOffer:step,goldStamps:4}),true,1);
    assert.equal(p.goldStamps,4);
    assert.equal(maniaHits(p),step+1);
    assert.equal(maniaFactor(p),4+step*2);
    const q=finishMania(p,{receipt:{prize:0}},(n,hits)=>({...n,hits}));
    assert.equal(q.nails[0].hits,step+1);
    assert.equal(q.nails[1].state,"sanguinante");
    assert.equal(q.lastPact.factor,maniaFactor(p));
    assert.equal(pactRows(q.lastPact)[3][1],"Graffiata → Sanguinante");
    assert.equal(q.maniaOffer,step===2?null:step+1);
    assert.equal(q.counterSign,null);
    assert.equal(maniaFactor(q),1);
  }
});
test("Patto semplice e rifiuto non intaccano l’altro dito. Il riposo non restituisce il costo già pagato",()=>{
  const p=player();
  for(const accept of [true,false]){
    const q=chooseMania(p,accept);
    assert.equal(q.nails,p.nails);
    assert.equal(q.goldStamps,2);
    assert.equal(maniaFactor(q),accept?2:1);
  }
  const washed=resetFever(chooseMania(p,true,1));
  assert.equal(washed.goldStamps,3);
  assert.equal(washed.counterSign,null);
  assert.equal(maniaFactor(washed),1);
  assert.equal(washed.nails[1].state,"sanguinante");
});
test("Nel modello la strategia del terzo timbro firma solo se può attivare Oro e conservare almeno un altro dito",()=>{
  for(const [goldStamps,nails,sign] of [[2,[4,4,0,0,0],true],[2,[4,3,0,0,0],false],[1,[4,4,4,4,4],false],[3,[4,1,1,1,1],false]]){
    const p={money:200,goldStamps,nails,fever:5,wear:[0,0,0,0,0],policy:extraPolicies.terzo};
    collect(p,{paid:3},5,1);
    assert.equal(p.money,205);
    assert.equal(!!p.counterSign,sign);
    if(sign)assert.deepEqual(p.nails,[4,3,0,0,0]);
  }
});
