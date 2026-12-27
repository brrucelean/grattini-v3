import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {policies,collect} from "../scripts/scelte-v11.mjs";

const script=fileURLToPath(new URL("../scripts/simula-ricchezza.mjs",import.meta.url));
const p=overrides=>({money:100,policy:policies.base,nails:[4,4,4,4,4],wear:[0,0,0,0,0],...overrides});
test("Simulatore v11 · accettare o meno il patto non cambia il premio già incassato",()=>{
  for(const policy of Object.values(policies)){
    const state=p({policy,fever:5});
    collect(state,{paid:10},12,1);
    assert.equal(state.money,112);
    assert.equal(state.grattaMania,policy.mania!=="mai");
    assert.equal(state.consecutiveWins,policy.mania==="mai"?0:1);
  }
});
test("Simulatore v11 · Mania danneggia solo il dito attivo e la soglia è prudente",()=>{
  const state=p({policy:policies.sempre,nails:[0,1,4,4,4],wear:[0,1,2,0,0],grattaMania:true,grattaManiaTurns:2});
  collect(state,{paid:10},0,0);
  assert.deepEqual(state.nails,[0,0,4,4,4]);
  assert.deepEqual(state.wear,[0,0,2,0,0]);
  assert.equal(state.maxMania,4);
  assert.equal(state.grattaMania,false);
  const low=p({policy:policies.cauto,fever:5,nails:[0,0,3,4,4]});
  collect(low,{paid:10},12,1);
  assert.equal(low.grattaMania,false);
});
test("Simulatore v11 · Carta straccia e petali sopravvivono al passaggio da bottega a duello",()=>{
  const state=p({vices:[{id:"scarto"}],goldStamps:2,fortune:1,petals:3});
  collect(state,{paid:50},0,0);
  assert.equal(state.goldStamps,3);
  assert.equal(state.stampGains,1);
  assert.equal(state.petals,0);
  assert.equal(state.refunds,25);
  assert.equal(state.money,125);
  collect(state,{paid:50},120,1);
  assert.equal(state.goldStamps,0);
  assert.equal(state.goldRedeemed,1);
  assert.equal(state.money,245);
});
test("Simulatore v11 · la matrice di scelte è riproducibile, esiti completi e senza acquisti scoperti",()=>{
  const simulate=()=>spawnSync(process.execPath,[script,"25","1313","v11","abituale","audit","busta","tutte"],{encoding:"utf8"});
  const result=simulate();
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout,simulate().stdout);
  const groups=result.stdout.split("\nScelta ").slice(1);
  assert.equal(groups.length,Object.keys(policies).length);
  for(const group of groups){
    const row=group.match(/^Conteggi .*$/m)[0];
    assert.equal(row.match(/\d+/g).map(Number).reduce((a,b)=>a+b),25);
    assert.ok(Number(group.match(/con acquisti bloccati (\d+)/)[1])>0);
  }
  assert.match(groups[0],/almeno a ×2 0 ×3 0 ×4 0/);
});
