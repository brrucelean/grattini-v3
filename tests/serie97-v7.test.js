import test from "node:test";
import assert from "node:assert/strict";
import {coinPile,bodiesFor,settle,WIDTH,HEIGHT} from "../src/utils/loose.js";
import {printBanco13,bancoPayout,expectedCredit} from "../src/utils/banco13.js";
import {createCatVisits,quickScratchIndices} from "../src/utils/blackCat.js";

test("Portamonete · importo esatto anche se il numero di pezzi è limitato",()=>{
  for(const n of [0,.45,1,3,7,10,10.25,99,999.99,30000]){
    const pile=coinPile(n);
    assert.equal(pile.reduce((a,b)=>a+b,0),Math.round(n*100));
    if(Number.isInteger(n) && n<=10) assert.equal(pile.length,n);
    assert.ok(pile.length<=25);
  }
});
test("Scatola · urto tra pezzi, caduta e arresto fra le pareti",()=>{
  const pieces=bodiesFor([{},{}],true);
  Object.assign(pieces[0],{x:300,y:100,vx:400});
  Object.assign(pieces[1],{x:360,y:100,vx:-400});
  const tick=()=>settle(pieces,null,1/60,{x:0,y:0});
  assert.ok(tick()>0);
  assert.ok(pieces[0].vx<0 && pieces[1].vx>0);
  Object.assign(pieces[1],{z:100,vx:1800,vy:-1900});
  for(let i=0;i<240;i++) tick();
  for(const p of pieces) {
    assert.equal(p.z,0);
    assert.ok(p.x>=p.r && p.x<=WIDTH-p.r && p.y>=p.r && p.y<=HEIGHT-p.r);
  }
});
test("Banco 13 · scelta valida, puntata limitata al credito, valore medio invariato",()=>{
  assert.equal(expectedCredit(.16),62.8);
  for(const high of [false,true]){
    const ticket=printBanco13(high), {credit,numbers,draw}=ticket;
    assert.equal(new Set(numbers).size,4);
    assert.ok(numbers.includes(13)&&numbers.includes(draw));
    assert.equal(bancoPayout(ticket,null,0),credit);
    for(const stake of [credit/2,credit]){
      const payouts=numbers.map(n=>bancoPayout(ticket,n,stake));
      assert.equal(Math.max(...payouts),credit+3*stake);
      assert.equal(Math.min(...payouts),credit-stake);
      assert.equal(payouts.reduce((a,b)=>a+b,0)/4,credit);
    }
    assert.throws(()=>bancoPayout(ticket,13,credit*2),RangeError);
    assert.throws(()=>bancoPayout(ticket,42,credit),RangeError);
  }
});
test("Porta Sfortuna · Gratta tutto si ferma al salto e dopo un’assenza torna il gatto",()=>{
  for(const n of [1,2,3]){
    const v=createCatVisits(),cells=Array.from({length:9},(_,i)=>({isJolly:i===8,isItem:i===7}));
    let cat=v.plan(.99,(n-.5)/3);
    const list=quickScratchIndices(cells,cat);
    assert.equal(list.length,n);
    for(const i of list) {
      assert.equal(cat.phase,"waiting");
      cells[i].scratched=true;
      cat=v.advance(cat,cells,i);
    }
    assert.equal(cat.phase,"hunt");
    assert.ok(cat.target>=n && cat.target<7);
    assert.equal(quickScratchIndices(cells,cat).length,9-n);
    const absent=v.plan(.95);
    assert.equal(absent.phase,"absent");
    v.advance(absent,cells,0);
    assert.equal(v.plan(.99).phase,"waiting");
  }
});
