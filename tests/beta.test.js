import test from "node:test";
import assert from "node:assert/strict";
import {recordBalance} from "../src/utils/runLedger.js";
import {recoverAtGate,enterBoss} from "../src/utils/counter.js";
import {createTokenState,rewindPlayer,onNodeResolved} from "../src/utils/tokens.js";
import {collectRisk,boltGuard} from "../src/utils/collectRisk.js";
import {discOffer,openChances,miniPrize} from "../src/utils/ticketBeats.js";
import {ticketExtras,creditExtras} from "../src/utils/ticketExtras.js";

import {makeGrattatore} from "../src/data/items.js";

const tokens=id=>({...createTokenState(),equipped:id});
test("Scontrino · ricorda il primo massimo, anche con due movimenti prima del render",()=>{
  const move=(p,money,where)=>recordBalance(p,{...p,money},where);
  let p=move({money:0},120,"Tappa 2");
  p=move(p,80,"Locanda");
  p=move(p,120,"Tappa 3");
  assert.equal(p.peakAt,"Tappa 2");
  p=move(p,123.51,"Ruota");
  p=move(p,0,"KO");
  assert.equal(p.peakAt,"Ruota");assert.equal(p.peakMoney,123.51);
});
test("Pegno · riscatto alla soglia solo se restano i soldi per entrare, anche con busta",()=>{
  const p={money:245,pledge:{due:45,relic:{id:"occhio"}},relics:[],sealedFor:200};
  assert.equal(recoverAtGate({...p,money:244.99},200).pledge,p.pledge);
  assert.equal(recoverAtGate({...p,sealedFor:220},200).pledge,p.pledge);
  const r=recoverAtGate(p,200);
  assert.equal(r.money,200);assert.equal(r.relics.length,1);assert.equal(recoverAtGate(r,200),r);
  assert.equal(enterBoss(p).forfeited[0].id,"occhio");
});
test("VHS · ultimo dito soltanto, un riavvolgimento per quartiere, nessun debito",()=>{
  const dead={state:"morta",implant:"oro",implantUses:1,cremaHP:3,smalto:2,scratchCount:3};
  const p={nails:[dead,dead],activeNail:1,money:10,tokens:tokens("vhs")};
  const r=rewindPlayer(p,0);
  assert.equal(r.money,0);assert.equal(r.nails[0],dead);assert.equal(r.nails[1].state,"sana");
  assert.equal(r.nails[1].implant,null);assert.equal(r.nails[1].smalto,0);
  const again={...p,tokens:r.tokens};
  assert.equal(rewindPlayer(again,0),again);assert.equal(rewindPlayer(again,1).money,0);
  for(const s of [{...p,money:9.99},{...p,tokens:tokens("ottone")},{...p,nails:r.nails}])assert.equal(rewindPlayer(s,0),s);
});
test("Flipper · rimbalzo ABA, nessuna ricompensa per sequenze sovrapposte o cambi",()=>{
  let t=tokens("flipper");
  const steps=seq=>seq.map(type=>{const r=onNodeResolved(t,{type});t=r.state;return r.money});
  assert.deepEqual(steps(["ladro","locanda","ladro","locanda","ladro"]),[0,0,15,0,0]);
  t={...t,equipped:"ottone"};steps(["ladro"]);t={...t,equipped:"flipper"};
  assert.deepEqual(steps(["locanda"]),[0]);
});
test("Ferro da Stiro · paga al quinto passaggio senza azzerare l’usura",()=>{
  let t=tokens("ferroStiro");
  for(let i=1;i<=5;i++){const r=onNodeResolved(t,{type:"locanda"});assert.equal(r.money,i===5?20:0);assert.equal(r.resetWear,false);t=r.state}
});
test("Bullone · conta solo gli STOP visibili e usa la pedina fissata alla tappa",()=>{
  const bolt=makeGrattatore("bullone"),stop={scratched:true,isStop:true};
  const ts={...tokens("ottone"),snapshot:{tokenId:"magnetica"}};
  assert.equal(boltGuard([],bolt).left,1);
  assert.equal(boltGuard([stop],bolt).left,0);
  assert.deepEqual(boltGuard([stop,{isStop:true}],bolt,ts),{limit:2,left:1,stops:4});
  assert.equal(boltGuard([stop,stop],bolt,ts).left,0);
  assert.equal(collectRisk(12,false,3),.25);
});
test("Disco · offerta identica con ultima casella vincente o perdente",()=>{
  const card={matchNeeded:3,cost:20,paid:18},tool=makeGrattatore("discoRotto");
  for(const symbol of ["a","b"]){
    const c=openChances([{symbol:"a",scratched:true},{symbol:"a",scratched:true},{symbol}],3);
    assert.equal(discOffer(card,tool,1,c.targets),10);
    for(const bad of [{paid:0},{isContrabbando:true},{bluffCard:true}])assert.equal(discOffer({...card,...bad},tool,1,c.targets),0);
    for(const n of [0,4])assert.equal(discOffer(card,tool,n,c.targets),0);
  }
});
test("Chiave · solo una sconfitta pagata completata dà il Bottone",()=>{
  const p={money:0,nails:[{state:"sana"}],activeNail:0,grattatori:[],equippedGrattatore:makeGrattatore("chiaveOttone")};
  const card={tier:3,paid:16,mechanic:"match"};
  assert.equal(creditExtras(p,ticketExtras(p,card,0)).grattatori[0].id,"bottone");
  for(const x of [ticketExtras(p,card,1),ticketExtras(p,card,0,{abandoned:true}),ticketExtras(p,{...card,tier:2},0),ticketExtras(p,{...card,paid:0},0)])assert.equal(x.spare,undefined);
});
test("Tavoli speciali · il premio dei grattatori si calcola anche senza griglia",()=>{
  for(const [id,value] of [["moneta_oro",40],["moneta_argento",20],["plettro",20],["bottone",12],["gettoneLavaggio",10]]){
    assert.equal(miniPrize(10,makeGrattatore(id)).prize,value);assert.equal(miniPrize(0,makeGrattatore(id)).prize,0);
  }
});

test("Maneki Neko · bonus dopo il metallo, mai su una sconfitta",()=>{
  assert.equal(miniPrize(10,makeGrattatore("moneta_oro"),true).prize,44);
  assert.equal(miniPrize(0,makeGrattatore("moneta_oro"),true).prize,0);
});
