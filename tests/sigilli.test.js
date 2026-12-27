import test from "node:test";
import assert from "node:assert/strict";
import {resolveSeal,finishMania,maniaFactor,maniaHits} from "../src/utils/mania.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
const ready={nails:[{state:"sana"}],activeNail:0,fever:6,maniaOffer:0,consecutiveWins:2};
test("La rinuncia scarica solo la febbre. Il sigillo si gioca una volta",()=>{
  for(const result of ["pass","win","hit"]){
    const p=resolveSeal(ready,result);
    assert.equal(p.maniaOffer,null);
    assert.equal(p.fever,0);
    assert.equal(p.consecutiveWins,2);
    assert.equal(p.nails[0].state,result==="hit"?"graffiata":"sana");
    assert.equal(resolveSeal(p,"win"),p);
  }
});
test("Il triplo resta fino al primo premio, senza danni né nuove offerte",()=>{
  const won=resolveSeal(ready,"win");
  assert.equal(maniaFactor(won),3);
  assert.equal(maniaHits(won),0);
  const p=finishMania(won,{receipt:{prize:0}});
  assert.equal(p,won);
  const {total,steps}=ticketSettlement(5,"setteEMezzo",{player:{...p,consecutiveWins:0}});
  assert.equal(total,15);
  assert.deepEqual(steps.map(b=>b.label),["GrattaMania ×3"]);
  const after=finishMania(p,{receipt:{prize:total}});
  assert.equal(maniaFactor(after),1);
  assert.equal(after.maniaOffer,null);
  assert.deepEqual(after.nails,ready.nails);
});
test("Il rischio del sigillo considera protezioni, cambio di dito e ultima vita",()=>{
  const hit=(...nails)=>resolveSeal({...ready,nails},"hit");
  assert.equal(hit({state:"sana",cremaHP:1}).nails[0].cremaHP,0);
  assert.equal(hit({state:"kawaii",smalto:1}).nails[0].state,"kawaii");
  assert.equal(hit({state:"sana",implant:"oro",implantUses:1}).nails[0].state,"sana");
  assert.equal(hit({state:"marcia"},{state:"sana"}).activeNail,1);
  assert.equal(hit({state:"marcia"}).sealFatal,true);
});
