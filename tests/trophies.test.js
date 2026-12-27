import test from "node:test";
import assert from "node:assert/strict";
import {advanceTrophies, trophyCounts, goals, recordMilestone} from "../src/utils/trophyProgress.js";
import {ACHIEVEMENTS, TROPHY_HINTS} from "../src/data/achievements.js";
import {setPractice} from "../src/utils/storage.js";

test("Sognatore · solo tre camere distinte, nessuna ripetizione",()=>{
  const counts=["Bettola","Bettola","Kawaii","Suite","Sottoscala"].reduce((p,r)=>advanceTrophies(p,"room",r),{});
  assert.equal(trophyCounts(counts).dreamer,3);
  assert.deepEqual(counts.rooms,["Bettola","Kawaii","Suite"]);
});
test("Chirurgo · il record non somma impianti di partite diverse",()=>{
  const first=advanceTrophies({},"implants",2);
  assert.equal(advanceTrophies(first,"implants",1),first);
  assert.equal(trophyCounts(first,17).scratcher,17);
});
test("Riccone e Paperone · doppia soglia e contatori persistenti, pratica isolata",()=>{
  const saved=new Map(), prizes=[];
  globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const mark=(kind,n)=>recordMilestone(kind,n,id=>prizes.push(id));
  try{
    setPractice(true);
    mark("cash",1200);
    assert.equal(saved.size,0);
    setPractice(false);
    mark("cash",1250);
    mark("cash",1400);
    mark("cash",300);
    for(let i=0;i<6;i++)mark("slot",1);
    assert.deepEqual(prizes,["rico","paperone","gambler"]);
  }finally{setPractice(false);delete globalThis.localStorage}
});
test("Trofei · identificativi unici, contatori validi e un indizio per ogni segreto",()=>{
  const ids=new Set(ACHIEVEMENTS.map(a=>a.id));
  assert.equal(ids.size,ACHIEVEMENTS.length);
  for (const id of Object.keys(goals)) assert.ok(ids.has(id));
  for (const a of ACHIEVEMENTS) assert.equal(!!TROPHY_HINTS[a.id],a.secret);
});
