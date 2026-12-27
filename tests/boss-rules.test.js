import test from "node:test";
import assert from "node:assert/strict";
import {bossEffect,brokerOffer,dragonSuit} from "../src/utils/bossRules.js";
import {beginLane,canGrabLane,pathAt} from "../src/utils/steadyHand.js";
import {getStatusChips} from "../src/components/shell/statusChips.js";
const eff=(name,types,turn=1,hp=100)=>bossEffect(name,[...types].map(c=>({category:({a:"COMBATTIMENTO",p:"DIFESA",d:"DENARO"})[c]})),turn,hp,100);
test("Il Broker paga il primo Premio una volta a turno",()=>{
 assert.equal(eff("Il Broker","pa").cash,0);
 assert.equal(eff("Il Broker","pad").cash,12);
 assert.equal(eff("Il Broker","dad").cash,0);
});
test("Scoperto solo dal Broker entro 60 euro, vita arrotondata per eccesso",()=>{
 for(const [money,hp] of [[139.99,0],[140,60],[141,59],[141.12,59],[199.99,1],[200,0],[NaN,0]])assert.equal(brokerOffer("Il Broker",money),hp);
 assert.equal(brokerOffer("Il Romanaccio",145),0);
});
test("Tassametro guarda le coppie consecutive e paga una chiusura pulita",()=>{
 assert.equal(eff("Il Romanaccio","aa").shield,8);
 assert.equal(eff("Il Romanaccio","aad").cash,0);
 assert.equal(eff("Il Romanaccio","dad").cash,18);
 assert.equal(eff("Il Romanaccio","app").shield,8);
});
test("Mano morta annulla la quarta solo con tre tipi distinti",()=>{
 for(const types of ["dap","dpa","pad","pda","apd","adp"])assert.equal(eff("Il Napoletano",types).cancelExtra,true);
 for(const types of ["ap","dpp","aaa"])assert.equal(eff("Il Napoletano",types).cancelExtra,false);
});
test("La scaglia ruota e colpisce una volta, danno doppio a metà vita",()=>{
 const boss="Il Drago d'Oro";
 assert.equal(dragonSuit(1),dragonSuit(4));
 for(const [i,c] of [..."pda"].entries()){
  assert.equal(eff(boss,c,i+1).breakShield,false);
  assert.equal(eff(boss,"a"+c,i+1).direct,8);
  assert.equal(eff(boss,"a"+c,i+1,50).direct,16);
  assert.equal(eff(boss,"a"+c+c,i+1,50).direct,0);
  assert.equal(eff(boss,"a"+c,i+2).breakShield,false);
 }
});
test("VIA accetta anche il margine sinistro, senza saltare la pista",()=>{
 for(const r of [0,1,2]){
  const s=beginLane(),y=pathAt(s.x,r).center;
  for(const x of [0,.02,.07])assert.ok(canGrabLane(s,x,y,r));
  assert.ok(!canGrabLane(s,.2,y,r));
  assert.ok(!canGrabLane(s,.02,y+.12,r));
  assert.ok(!canGrabLane({...s,x:.6},.02,y,r));
 }
});
test("Il cassetto Effetti mostra i favori rimasti, non quelli spesi",()=>{
 const chips=getStatusChips({npcFavors:{cero:true,scontrino:false,verbale:10},nails:[],items:[],grattatori:[],relics:[]});
 assert.ok(chips.some(c=>c.key==="cero") && chips.some(c=>c.key==="verbale"));
 assert.ok(!chips.some(c=>c.key==="scontrino"));
});
