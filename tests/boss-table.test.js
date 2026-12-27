import test from "node:test";
import assert from "node:assert/strict";
import {dealDuelHand} from "../src/utils/combat.js";

const suits=["COMBATTIMENTO","DIFESA","DENARO"];
function full(hand){
  assert.equal(hand.length,9);
  assert.equal(new Set(hand.map(c=>c.mark)).size,9);
  for(const suit of suits)assert.equal(hand.filter(c=>c.category===suit).length,3);
}

test("Boss · nove tecniche uniche, tre per tipo, poi 6, 3 e una nuova mano",()=>{
  let hand=dealDuelHand([],[],true);
  for(let n=0;n<40;n++){
    full(hand);
    const original=hand.slice();
    for(const c of original)Object.freeze(c);
    const spent=new Set();
    for(const turn of [[8,3,4],[1,0,6],[2,5,7]]){
      const before=Object.freeze(hand);
      hand=dealDuelHand(before,turn,true);
      turn.forEach(i=>spent.add(i));
      if(spent.size===9){
        full(hand);
        assert.ok(hand.every(c=>!original.includes(c)));
      }else{
        assert.equal(hand.filter(Boolean).length,9-spent.size);
        original.forEach((card,i)=>assert.equal(hand[i],spent.has(i)?null:card));
      }
    }
  }
});

test("Boss · spendere tutte le parate non ne fa comparire altre",()=>{
  const hand=dealDuelHand([],[],true);
  const spent=hand.flatMap((card,i)=>card.category==="DIFESA"?[i]:[]);
  const next=dealDuelHand(hand,spent,true);
  assert.equal(next.filter(Boolean).length,6);
  assert.equal(next.some(c=>c?.category==="DIFESA"),false);
});

test("Duello ordinario · nove nuove carte per turno, la tecnica appena usata riposa",()=>{
  const hand=dealDuelHand([],[],false);
  const used=suits.map(s=>hand.findIndex(c=>c.category===s));
  const next=dealDuelHand(hand,used,false);
  assert.equal(next.filter(Boolean).length,9);
  assert.ok(next.every(c=>!hand.includes(c)));
  assert.equal(new Set(next.map(c=>c.mark)).size,6);
  for(const i of used)assert.ok(next.every(c=>c.mark!==hand[i].mark));
});
