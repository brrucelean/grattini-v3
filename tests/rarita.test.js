import test from "node:test";
import assert from "node:assert/strict";
import {EDITIONS,printPower,guardPrice,revealedPrint} from "../src/utils/duelPrint.js";
import {resolvePlayerCell,defenseAgainst} from "../src/utils/duelEffects.js";
import {viceCounter} from "../src/utils/vices.js";
import {dealDuelHand} from "../src/utils/combat.js";
import {PLAYER_COMBAT_CELLS} from "../src/data/combat.js";

const prints=Object.keys(EDITIONS);
const card=(category,effect,edition)=>({...PLAYER_COMBAT_CELLS[category].find(c=>c.effect===effect),category,edition});
const effect=(category,id,edition)=>resolvePlayerCell(card(category,id,edition),{loot:80,damaged:true});
test("Ogni mano di nove vale in media ×1 prima di arrotondare",()=>{
  for (const boss of [true,false]){
    const hand=dealDuelHand([],[],boss);
    assert.equal(hand.reduce((sum,c)=>sum+printPower(100,c.edition),0),900);
  }
});
test("Tutti gli attacchi scalano con la stampa e mostrano il valore effettivo",()=>{
  for(const {effect:id} of PLAYER_COMBAT_CELLS.COMBATTIMENTO){
    let prior=0;
    for(const edition of prints){
      const c=card("COMBATTIMENTO",id,edition);
      const r=resolvePlayerCell(c);
      assert.ok(r.dmg>prior);
      assert.equal(parseInt(revealedPrint(c).desc),r.dmg);
      prior=r.dmg;
    }
  }
  assert.deepEqual(prints.map(e=>effect("COMBATTIMENTO","damageNail",e).dmg),[10,26,34,42]);
  assert.deepEqual(prints.map(e=>effect("COMBATTIMENTO","stealMoney",e).loot),[3,8,10,13]);
});
test("Premi graduati, penalità di Berserk e scudo di All-in invariati",()=>{
  assert.deepEqual(prints.map(e=>effect("DENARO","allIn",e).loot),[12,30,39,48]);
  for(const edition of prints){
    const c=card("DENARO","money",edition);
    assert.equal(revealedPrint(c).name,"+€"+resolvePlayerCell(c).loot);
    assert.equal(effect("DENARO","allIn",edition).enemyShield,15);
    assert.equal(effect("COMBATTIMENTO","berserk",edition).self,1);
  }
});
test("La parata resta possibile con la carta povera. Fortezza Holo non costa nulla",()=>{
  assert.deepEqual(prints.map(e=>viceCounter({},e)),[6,14,18,22]);
  assert.deepEqual(prints.map(e=>viceCounter({vices:[{id:"ripicca"}]},e)),[12,28,36,44]);
  assert.deepEqual(prints.map(e=>guardPrice(card("DIFESA","fortress",e))),[15,10,5,0]);
  for(const e of prints){
    const f=effect("DIFESA","fortress",e);
    assert.equal(defenseAgainst(f,{category:"COMBATTIMENTO"}),"guard");
    assert.equal(-f.loot,guardPrice(card("DIFESA","fortress",e)));
    assert.equal(defenseAgainst(effect("DIFESA","block",e),{category:"COMBATTIMENTO"}),"timed");
  }
});
test("Due Consunte distinte, sempre sotto il valore di una comune",()=>{
  for(const boss of [true,false]){
    const hand=dealDuelHand([],[],boss);
    assert.deepEqual(hand.filter(c=>c.edition==="consunta").map(c=>c.wear),[1,2]);
    assert.equal(hand.filter(c=>c.edition==="carta").length,4);
    assert.equal(printPower(100,"consunta"),40);
    assert.equal(printPower(100,"carta"),100);
  }
});
