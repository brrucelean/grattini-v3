import test from "node:test";
import assert from "node:assert/strict";
import {traceLane,beginLane,FINISH,START,pathAt,restartLane} from "../src/utils/steadyHand.js";
import {createCatVisits} from "../src/utils/blackCat.js";
import {generateCard} from "../src/utils/card.js";

function follow(state,route) {
  const x0=state.x;
  for(let i=1;i<=180;i++){
    const x=x0+(FINISH-x0)*i/180;
    state=traceLane(state,x,pathAt(x,route).center,route);
  }
  return traceLane(state,FINISH,.5,route);
}

test("Doppio o Nulla · tutte le piste si possono finire senza danni",()=>{
  for(let r=0;r<3;r++) {
    const state=follow(beginLane(),r);
    assert.equal(state.hits,0);
    assert.equal(state.done,true);
    assert.equal(state.x,FINISH);
    assert.equal(traceLane(state,.1,.2,r),state);
  }
});

test("Ogni contatto distinto costa un danno, trascinare sulla linea ne costa uno",()=>{
  let state=beginLane();
  for(let i=0;i<60;i++) state=traceLane(state,START,.2);
  assert.equal(state.hits,1);
  assert.equal(state.x,START);
  state=traceLane(state,START,.5);
  state=traceLane(state,START,.2);
  assert.equal(state.hits,2);
  assert.equal(traceLane(state,START,.75).hits,3);
});

test("Una scorciatoia non salta le curve, si riprende dalla tacca",()=>{
  for(let r=0;r<3;r++) {
    const s=traceLane(beginLane(),.98,.5,r);
    assert.equal(s.hits,1);
    assert.equal(s.done,false);
    const end=follow(restartLane(s,r),r);
    assert.ok(end.done);
    assert.equal(end.hits,1);
  }
});

test("Il gatto è occasionale, il jolly resta stampato anche senza di lui",()=>{
  const {cells}=generateCard("portaFortuna");
  const original=structuredClone(cells);
  const visits=createCatVisits();
  const first=visits.plan(.99,0);
  assert.equal(first.phase,"waiting");
  assert.equal(first.target,undefined);
  visits.advance(first,cells.map((c,i)=>({...c,scratched:i===0})),0);
  assert.equal(visits.plan(.499).phase,"waiting");
  assert.equal(visits.plan(.5).phase,"absent");
  assert.equal(visits.plan(.98).target,undefined);
  assert.ok(cells.some(c=>c.isJolly));
  assert.deepEqual(cells,original);
});
