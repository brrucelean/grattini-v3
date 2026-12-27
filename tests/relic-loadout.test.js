import test from "node:test";
import assert from "node:assert/strict";
import { RELIC_DEFS, makeGrattatore } from "../src/data/items.js";
import { readRelicLoadout, toggleStartingRelic, pickNewRelic } from "../src/utils/hasRelic.js";
import { dragonTeeth, bite } from "../src/utils/nightGames.js";
import { pawnRelic, enterBoss } from "../src/utils/counter.js";
import { effectiveFortuneOf } from "../src/utils/fortune.js";
import { ticketExtras } from "../src/utils/ticketExtras.js";
import {createTokenState,onNodeResolved} from "../src/utils/tokens.js";
import {viceCounter} from "../src/utils/vices.js";
import {restPlayer} from "../src/utils/inn.js";

const relic = id => ({id, ...RELIC_DEFS[id]});
const ids = Object.keys(RELIC_DEFS);

test("Reliquiario • il vecchio salvataggio conserva le scoperte e le prime due scelte",()=>{
  const legacy = ["manekiNeko","cornetto","occhioTigre","malocchio","dadoTruccato"];
  const list = readRelicLoadout(["malocchio",null,"nonEsiste"], [...legacy,"manekiNeko","constructor"]);
  assert.deepEqual(list.enabled, legacy.slice(0,2));
  assert.equal(list.overflow,3);
  assert.deepEqual(new Set(list.discovered),new Set(legacy));
  assert.deepEqual(readRelicLoadout("non valido",null), {discovered:[],enabled:[],overflow:0});
});

test("Reliquiario • blocca la terza scelta, lo scambio è esplicito, niente reliquie sconosciute",()=>{
  let load=[];
  assert.equal(toggleStartingRelic(load,[],"cornetto"),load);
  load=toggleStartingRelic(load,ids,"dadoTruccato");
  load=toggleStartingRelic(load,ids,"malocchio");
  assert.equal(toggleStartingRelic(load,ids,"cornetto"),load);
  load=toggleStartingRelic(load,ids,"malocchio");
  load=toggleStartingRelic(load,ids,"cornetto");
  assert.deepEqual(load,["dadoTruccato","cornetto"]);
});

test("Reliquiario • in partita si possono trovare le altre sei. Il pegno non consente doppioni",()=>{
  const p={money:0,relics:[relic("cornetto"),relic("manekiNeko")]};
  const q=pawnRelic(p,0,"cornetto");
  for(let i=0;i<ids.length-2;i++){
    const found=pickNewRelic(q);
    assert.ok(found && found.id!=="cornetto" && !q.relics.some(r=>r.id===found.id));
    q.relics.push(found);
  }
  assert.equal(pickNewRelic(q),null);
  assert.equal(pickNewRelic(enterBoss(q)),null);
});

test("Cornetto e Unghia Finta • due sconfitte pagate bastano al rimborso anche con Fortuna negativa",()=>{
  const p={relics:[relic("cornetto")], equippedGrattatore:makeGrattatore("unghiaFinta"),fortune:-3};
  assert.equal(effectiveFortuneOf(p),1);
  const card={id:"puzzle",paid:5};
  const one=ticketExtras(p,card,0);
  assert.equal(one.petals,2);
  assert.equal(ticketExtras({...p,petals:one.petals},card,0).refund,5);
  assert.equal(ticketExtras(p,card,0,{abandoned:true}).petals,undefined);
});

// Su 12 denti soltanto fuoco e incenso modificano il calore.
// Enumera le sequenze equiprobabili di questi sette, senza tiri simulati.
function completes(malocchio,tiger,hotLast=false){
  const teeth=dragonTeeth({cells:[]},malocchio);
  let fires=teeth.filter(t=>t.kind==="fire").length;
  const incense=teeth.filter(t=>t.kind==="incense").length;
  let passed=0,all=0;
  function walk(f,i,state,shield,alive){
    if(!f&&!i) {
      all++;
      if(alive && (!hotLast || bite(state,{kind:"fire"},shield).heat<2)) passed++;
      return;
    }
    if(f){
      const next=bite(state,{kind:"fire"},shield);
      walk(f-1,i,next,false,alive && next.heat<2);
    }
    if(i) walk(f,i-1,bite(state,{kind:"incense"}),shield,alive);
  }
  walk(fires-Number(hotLast),incense,{heat:0,gold:0,ruby:false},tiger,true);
  return [passed,all];
}

test("Drago • Malocchio e Tigre escludono il secondo fuoco. Uno solo cambia il rischio",()=>{
  assert.deepEqual(completes(false,false),[1,35]);
  assert.deepEqual(completes(false,true),[5,35]);
  assert.deepEqual(completes(true,false),[15,21]);
  assert.deepEqual(completes(true,true),[21,21]);
  assert.deepEqual(completes(false,false,true),[1,20]);
  assert.deepEqual(completes(false,true,true),[4,20]);
  assert.deepEqual(completes(true,false,true),[5,6]);
  assert.deepEqual(completes(true,true,true),[6,6]);
});


test("Orologio · conta tappe senza duelli anche cambiando pedina, senza duplicare il premio del Ferro",()=>{
  let t=createTokenState();
  const go=(won=null,watch=true,type="tabaccaio")=>{
    const r=onNodeResolved(t,{type},{watch,won});t=r.state;
    return [r.resetWear,r.money];
  };
  go(null,true,"start");
  go();go();go(false);
  assert.equal(t.counters.quietHours,0);
  assert.deepEqual(go(),[false,0]);
  t={...t,equipped:"ferroStiro"};
  assert.deepEqual(go(),[false,0]);
  assert.deepEqual(go(),[true,0]);
  go();assert.deepEqual(go(),[false,20]);
  assert.deepEqual(go(null,false),[false,0]);
  assert.equal(t.counters.quietHours,0);
});

test("Chiave · richiede la radio, Specchio · somma dopo Ripicca e si spegne in pegno",()=>{
  const p={money:15,nails:[],relics:[relic("chiaveNotte"),relic("specchio")]};
  const room={cost:10,heals:1};
  assert.equal(restPlayer(p,room).fortuneTurns,undefined);
  assert.equal(restPlayer(p,room,true).fortuneTurns,4);
  assert.equal(restPlayer({...p,relics:[]},room,true).fortuneTurns,2);
  assert.equal(viceCounter(p),21);
  assert.equal(viceCounter({...p,vices:[{id:"ripicca"}]}),35);
  assert.equal(viceCounter(pawnRelic(p,0,"specchio")),14);
});
