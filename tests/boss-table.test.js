import test from "node:test";
import assert from "node:assert/strict";
import {dealDuelHand,swapDuelCards} from "../src/utils/combat.js";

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

test("Miniboss e duelli ordinari · le carte escono solo dopo l’uso, 9 → 6 → 3 → 9",()=>{
  let h=dealDuelHand([],[],false);
  for(const suit of suits)assert.equal(h.filter(c=>c.category===suit).length,3);
  const old=h;
  const used=suits.map(s=>h.findIndex(c=>c.category===s));
  h=dealDuelHand(h,used,false);
  assert.equal(h.filter(Boolean).length,6);
  assert.ok(h.every((c,i)=>used.includes(i)?!c:c===old[i]));
  h=dealDuelHand(h,h.flatMap((c,i)=>c?[i]:[]).slice(0,3),false);
  assert.equal(h.filter(Boolean).length,3);
  const next=dealDuelHand(h,h.flatMap((c,i)=>c?[i]:[]),false);
  assert.equal(next.filter(Boolean).length,9);
  assert.ok(next.every(c=>!old.includes(c)));
  assert.equal(new Set(next.map(c=>c.mark)).size,6);
});
test("Scambio carte · conserva valore ed effetto. Giocate e scarti restano fermi",()=>{
  for(const boss of [true,false]){
    const h=Object.freeze(dealDuelHand([],[],boss));
    const a=swapDuelCards(h,[2],0,8);
    assert.equal(a[0],h[8]);assert.equal(a[8],h[0]);
    assert.equal(swapDuelCards(a,[2],2,5),a);
    const b=dealDuelHand(a,[1,2,3],boss);
    assert.equal(b[0],h[8]);assert.equal(b[8],h[0]);
    assert.equal(swapDuelCards(b,[],0,1),b);
  }
});
