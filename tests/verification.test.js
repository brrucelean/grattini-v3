import test from "node:test";
import assert from "node:assert/strict";
import {makeGrattatore} from "../src/data/items.js";
import {rechargeTools, spendGrattatoreUse} from "../src/utils/grattatore.js";
import {refillGod} from "../src/utils/godMode.js";
import {createTokenState} from "../src/utils/tokens.js";
import {degradeNailObj,hitReceipt} from "../src/utils/nail.js";

test("Scintille ricarica anche il secondo Bottone in mano e non tocca la serie del Porta-Chiavi",()=>{
  const keys={...makeGrattatore("portaChiavi"),consecutiveLosses:2};
  const bag=[makeGrattatore("bottone"),makeGrattatore("bottone"),keys];
  const p={grattatori:bag,equippedGrattatore:{...bag[1],inventoryIdx:1}};
  const charged=rechargeTools(p);
  assert.deepEqual(charged.grattatori.map(g=>g.usesLeft),[3,3,99]);
  assert.equal(charged.equippedGrattatore.usesLeft,3);
  assert.equal(charged.grattatori[2],keys);
  assert.equal(bag[1].usesLeft,1);
  const spent=spendGrattatoreUse(charged);
  assert.equal(spent.equippedGrattatore.usesLeft,2);
  assert.equal(spent.grattatori[0].usesLeft,3);
  assert.equal(spent.grattatori[1].usesLeft,2);
  assert.equal(rechargeTools({...p,equippedGrattatore:null}).equippedGrattatore,null);
});
test("Rifornisci tutto azzera anche le sconfitte del Porta-Chiavi in mano",()=>{
  const g={...makeGrattatore("portaChiavi"),consecutiveLosses:2};
  const p=refillGod({godMode:true,grattatori:[g],equippedGrattatore:{...g,inventoryIdx:0},items:[],relics:[],tokens:createTokenState(),scratchCards:[]});
  assert.deepEqual(p.equippedGrattatore,{...p.grattatori[0],inventoryIdx:0});
  assert.equal(p.equippedGrattatore.consecutiveLosses||0,0);
});
test("Lo scontrino separa colpi assorbiti, colpi misti e danni reali",()=>{
  const n={state:"sana",cremaHP:1,smalto:1};
  const report=k=>hitReceipt([n],[degradeNailObj(n,k)]);
  assert.deepEqual(report(1),[{hurt:false,text:"Dito 1 · Crema 1 → 0"}]);
  assert.deepEqual(report(2),[{hurt:false,text:"Dito 1 · Crema 1 → 0 · Smalto 1 → 0"}]);
  assert.deepEqual(report(3),[{hurt:true,text:"Dito 1 · Crema 1 → 0 · Smalto 1 → 0 · Sana → Graffiata"}]);
  const iron={state:"sana",implant:"ferro",implantUses:2};
  assert.deepEqual(hitReceipt([iron],[degradeNailObj(iron)]),[]);
});
