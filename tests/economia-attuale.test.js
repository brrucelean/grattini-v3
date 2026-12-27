import test from "node:test";
import assert from "node:assert/strict";
import {run,compare,strategies} from "../scripts/simula-attuale.mjs";

test("Banco attuale · seme ripetibile, strategia isolata e casualità del gioco ripristinata",()=>{
  const random=Math.random;
  const before=run(421,"serie");
  run(441,"rigida");
  assert.deepEqual(run(421,"serie"),before);
  assert.equal(Math.random,random);
  assert.throws(()=>run(421,"inesistente"));
  assert.throws(()=>compare(-1));
});

test("Banco attuale · nessun conteggio perso, stalli e limite di giri distinti dal KO",()=>{
  const n=10;
  const table=compare(n,421,"esordiente");
  assert.deepEqual(table.map(r=>r.strategia),Object.keys(strategies));
  for(const row of table){
    assert.equal(row.vinte+row.ko+row.limite+row.stallo,n);
    const byZone=row.quartieri.split("/").map(Number);
    assert.deepEqual([...byZone].sort((a,b)=>b-a),byZone);
    assert.equal(byZone.at(-1),row.vinte);
    assert.ok(row.almeno10k<=row.vinte);
  }
});

test("Banco attuale · rispetto della soglia, bilancio degli scambi, serie e cerotti",()=>{
  let spent=0,tears=0;
  for(let i=0;i<12;i++){
    const seed=421+i*7919;
    const prudent=run(seed,"prudente"),rigid=run(seed,"rigida"),patched=run(seed,"rammendo");
    assert.equal(prudent.afterGate,0);
    assert.equal(rigid.tears+rigid.cuts+rigid.patches,0);
    assert.ok(patched.plays<=3*patched.turns);
    assert.ok(patched.tears<=4 && patched.cuts<=4);
    assert.ok(patched.patches<=patched.tickets);
    assert.ok(patched.nails.every(n=>Number.isInteger(n) && n>=0 && n<=4));
    assert.ok(patched.bossTurns<=patched.turns);
    spent+=patched.patches;tears+=patched.tears;
  }
  assert.ok(spent>0 && tears>0);
});
