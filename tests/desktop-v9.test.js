import test from "node:test";
import assert from "node:assert/strict";
import {sideGroups,usableDigit} from "../src/utils/handSide.js";
import {wallet,bundles} from "../src/utils/wallet.js";
import {thiefBag} from "../src/utils/thief.js";
test("Sinistra, piede, destra sempre nello stesso ordine, compreso l’alluce usurato",()=>{
  const dx=Array.from({length:5},()=>({state:"sana"})),sx=dx.map(n=>({...n,hand:"sx"}));
  const piede={state:"graffiata",hand:"piede"};
  for(const nails of [[...dx,piede,...sx],[...dx,...sx,piede]]){
    const groups=sideGroups(nails);
    assert.deepEqual(groups.map(g=>g.key),["sx","piede","dx"]);
    assert.equal(nails[groups[1].items[0]],piede);
    const i=groups[0].items[1];
    assert.equal(usableDigit(groups[0],nails,i),i);
    assert.equal(usableDigit(groups[0],nails.map((n,j)=>j===i?{state:"morta"}:n),i),groups[0].items[0]);
    assert.equal(usableDigit(groups[1],[...nails].map(()=>({state:"morta"})),2),undefined);
  }
});
test("Il Ladro rifiuta il Bottone e non chiama vuoto uno zaino con grattatori",()=>{
  const grattatori=[{id:"bottone"}];
  assert.match(thiefBag({grattatori}).refusal,/Bottone/);
  assert.match(thiefBag({grattatori}).risk,/restano tuoi/);
  assert.equal(thiefBag({grattatori}).accepts,false);
  assert.equal(thiefBag({grattatori,items:["crema"]}).accepts,true);
  assert.doesNotMatch(thiefBag({grattatori:[{id:"bullone"}]}).refusal,/vuoto/);
  assert.match(thiefBag({}).refusal,/vuoto/);
});
test("Ogni centesimo rimane nel portamonete, anche con le mazzette",()=>{
  for(const n of [0,.45,10,99.99,100,103,103.02,999,1250,10000.25,99000.04,1000000,1002703.36]){
    const {hundreds,coins}=wallet(n);
    const notes=bundles(hundreds);
    assert.ok(notes.length<=28);
    assert.ok(coins.length<=25);
    if(n>=1000)assert.ok(coins.length>=24 && notes.length>=9);
    if(n>=1000000)assert.ok(notes.length>=25);
    assert.equal(10000*notes.reduce((s,x)=>s+x,0)+coins.reduce((s,x)=>s+x,0),Math.round(n*100));
  }
  assert.deepEqual(wallet(103),{hundreds:1,coins:[100,100,100]});
});
