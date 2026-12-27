import test from "node:test";
import assert from "node:assert/strict";
import {finishMania} from "../src/utils/mania.js";
import {finalQuote,pactRows} from "../src/utils/lastReceipt.js";

const damage = nail => ({...nail,state:"morta"});
const base={nails:[{state:"sanguinante"}],activeNail:0,grattaMania:true,grattaManiaTurns:1};

test("Lo scontrino del patto usa solo il premio della partita in corso, anche senza storico",()=>{
  for (const grattedCards of [undefined,[],[{name:"Altro",prize:200}]]){
    const p={...base,grattedCards};
    const result=finishMania(p,{receipt:{name:"Puzzle",prize:0}},damage);
    assert.deepEqual(result.lastPact,{factor:3,alive:1,ended:true,before:"sanguinante",after:"morta",name:"Puzzle",prize:0});
    assert.deepEqual(pactRows(result.lastPact).at(-1),["Unghia","Sanguinante → Morta"]);
    assert.equal(pactRows(result.lastPact)[2][1],"€0");
    assert.match(finalQuote(result,{}),/Zero per 3/);
    assert.match(finalQuote({...result,items:["cremaRinforzante"]},{}),/nipoti/);
    assert.equal(p.lastPact,undefined);
    assert.equal(p.nails[0].state,"sanguinante");
  }
});

test("Nessuna falsa causa se il dito era già morto, se c’è protezione o se un altro dito è vivo",()=>{
  for (const p of [{...base,nails:[{state:"morta"}]},base,{...base,nails:[...base.nails,{state:"sana"}]}]){
    const result=finishMania(p,{},p===base?n=>n:damage);
    assert.equal(result.lastPact.ended,false);
    assert.equal(result.lastPact.prize,null);
    assert.equal(pactRows(result.lastPact).length,3);
  }
  assert.equal(finishMania({...base,grattaMania:false},{},damage).lastPact,undefined);
});

test("Il premio del patto resta leggibile a fine serie, incluse le frazioni di euro",()=>{
  const result=finishMania({...base,grattaManiaTurns:2},{receipt:{name:"Bocca del Drago",prize:20.5}},damage);
  assert.equal(result.lastPact.factor,4);
  assert.match(finalQuote(result,{}),/20,50/);
  assert.equal(result.grattaMania,false);
});
