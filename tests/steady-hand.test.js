import test from "node:test";
import assert from "node:assert/strict";
import {traceLane,beginLane,FINISH} from "../src/utils/steadyHand.js";
import {catVisit} from "../src/utils/blackCat.js";
import {generateCard} from "../src/utils/card.js";

test("Doppio o Nulla · gesto pulito, esito una sola volta",()=>{
  const state=traceLane(beginLane(),.98,.5);
  assert.equal(state.hits,0);
  assert.equal(state.done,true);
  assert.equal(state.x,FINISH);
  assert.equal(traceLane(state,.1,.2),state);
});

test("Ogni contatto distinto costa un danno, trascinare sulla linea ne costa uno",()=>{
  let state=traceLane(beginLane(),.3,.5);
  for(let i=0;i<60;i++) state=traceLane(state,.30+i*.001,.375);
  assert.equal(state.hits,1);
  assert.equal(state.x,.3);
  state=traceLane(state,.3,.5);
  state=traceLane(state,.35,.37);
  assert.equal(state.hits,2);
  assert.equal(traceLane(state,.35,.65).hits,3);
});

test("Aggirare la linea passando dall’esterno non permette di saltare la corsia",()=>{
  let state=traceLane(beginLane(),.2,.5);
  state=traceLane(state,.3,-1);
  state=traceLane(state,1,.5);
  assert.equal(state.x,.2);
  assert.equal(state.done,false);
  state=traceLane(state,.2,.5);
  assert.equal(traceLane(state,.95,.5).done,true);
});

test("Il gatto è occasionale, il jolly resta stampato anche senza di lui",()=>{
  const {cells}=generateCard("portaFortuna");
  const original=structuredClone(cells);
  assert.equal(catVisit(cells,.399).phase,"hunt");
  assert.equal(catVisit(cells,.4).phase,"absent");
  assert.equal(catVisit(cells,.98).target,undefined);
  assert.ok(cells.some(c=>c.isJolly));
  assert.deepEqual(cells,original);
});
