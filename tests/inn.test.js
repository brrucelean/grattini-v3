import test from "node:test";
import assert from "node:assert/strict";
import { dreamEffect, restPlayer, restedNails, restSummary } from "../src/utils/inn.js";
import { finishFortuneNode } from "../src/utils/fortune.js";
import { createTokenState, locandaRoom } from "../src/utils/tokens.js";

const sample = ["morta","graffiata","marcia","unghiaNera","piede","polliceVerde","kawaii"];
const nails = sample.map(state=>({state,scratchCount:3}));
const base = {nails, money:22.45, fever:5, fortune:0, tokens:{...createTokenState(),snapshot:{row:1}}};
const room = {heals:2,cost:22};

test("Vista mare • priorità alle ferite e saldo preciso anche coi centesimi",()=>{
  const result=restPlayer(base,room);
  assert.deepEqual(result.nails.map(n=>n.state),["morta","sana","sana",...sample.slice(3)]);
  assert.equal(result.fever,0);
  assert.equal(result.money,.45);
  assert.equal(result.fortune,0);
  assert.match(restSummary(nails,room),/2 unghie migliorano/);
  assert.equal(restPlayer(result,room,true),result);
  assert.deepEqual(nails.map(n=>n.state),sample);
});
test("Sottoscala • niente resurrezioni o declassamenti, niente addebito",()=>{
  const result=restPlayer(base,{isFloor:true,cost:0});
  assert.deepEqual(result.nails.map(n=>n.state),["morta","sana","sanguinante",...sample.slice(3)]);
  assert.equal(result.nails[2].scratchCount,1);
  assert.equal(result.money,base.money);
});
test("Suite • cinque cure al massimo, il Sassolino ne sottrae una",()=>{
  const wounds=Array.from({length:11},()=>({state:"morta"}));
  const suite={cost:110,heals:5};
  const discounted=locandaRoom({...createTokenState(),pouch:["sassolino"],equipped:"sassolino"},suite);
  assert.equal(restedNails(wounds,suite).filter(n=>n.state==="sana").length,5);
  assert.equal(restedNails(wounds,discounted).filter(n=>n.state==="sana").length,4);
});
test("Kawaii • salva anche le morte, conserva alluce e pollice speciale",()=>{
  const result=restedNails(nails,{kawaii:true});
  assert.equal(result[0].state,"kawaii");
  assert.equal(result[4].state,"piede");
  assert.equal(result[4].kawaiiToe,true);
  assert.equal(result[5].state,"polliceVerde");
});
test("Radio Sogno • due tappe complete dopo la Locanda",()=>{
  const wake=restPlayer(base,room,true);
  assert.equal(wake.fortuneEffects[0].source,"Radio Sogno");
  const afterInn=finishFortuneNode(wake);
  assert.equal(afterInn.fortuneTurns,2);
  assert.equal(finishFortuneNode(afterInn).fortune,1);
  assert.equal(finishFortuneNode(finishFortuneNode(afterInn)).fortune,0);
});

test("Sogno · l’avviso tiene conto della stanza e di Radio Sogno",()=>{
  const p={money:50,activeNail:0,nails:[{state:"graffiata"}]};
  const suite=restPlayer(p,{cost:20,kawaii:true});
  assert.match(dreamEffect(suite,"heal").text,/Kawaii · nessun cambiamento/);
  assert.match(dreamEffect(suite,"luck").text,/Nessun bonus/);
  const radio=restPlayer(p,room,true);
  assert.equal(dreamEffect(radio,"luck").player.fortune,0);
  assert.match(dreamEffect(radio,"heal").text,/Sana → Kawaii/);
  assert.equal(dreamEffect(radio,"heal").player.nails[0].state,"kawaii");
});
test("Incubo · mostra solo il danno effettivo, anche con protezioni",()=>{
  const hit=props=>dreamEffect({activeNail:0,nails:[{state:"sana",...props}]},"damage");
  assert.match(hit({cremaHP:2,smalto:1}).text,/Crema 2 → 1/);
  assert.equal(hit({cremaHP:2,smalto:1}).player.nails[0].smalto,1);
  assert.match(hit({smalto:1}).text,/Smalto 1 → 0/);
  assert.match(hit({implant:"ferro",implantUses:2}).text,/blocca il colpo/);
  assert.match(hit({}).text,/Sana → Graffiata/);
});
