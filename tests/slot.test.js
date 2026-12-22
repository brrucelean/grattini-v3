import test from "node:test";
import assert from "node:assert/strict";
import {SYMBOLS,spinResult,reelStrip,stops,spinCost} from "../src/components/shop/slotMath.js";

test("Slot: 216 esiti a 1 euro, coppia rimborsata, tris 12 e 777 a 50",()=>{
 assert.equal(spinCost,1);
 let total=0;
 const counts={lose:0,small:0,jackpot:0,superjackpot:0};
 for(const a of SYMBOLS)for(const b of SYMBOLS)for(const c of SYMBOLS){
   const {type,prize}=spinResult([a,b,c]);
   counts[type]++; total+=prize;
   assert.equal(prize,({lose:0,small:1,jackpot:12,superjackpot:50})[type]);
 }
 assert.equal(total,200);
 assert.deepEqual(counts,{lose:120,small:90,jackpot:5,superjackpot:1});
});
test("Rulli: tutti i passaggi partono e finiscono sul simbolo giusto",()=>{
 for(let i=0;i<3;i++)for(const a of SYMBOLS)for(const b of SYMBOLS){
   const strip=reelStrip(a,b,i,true);
   assert.equal(strip.at(-2),a);
   assert.equal(strip[1],b);
   assert.deepEqual(strip.slice(0,3),reelStrip(b,b,i,false));
 }
 assert.ok(stops[0]<stops[1] && stops[1]<stops[2]);
});
