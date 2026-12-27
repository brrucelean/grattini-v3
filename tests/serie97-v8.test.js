import test from "node:test";
import assert from "node:assert/strict";
import {combatFloor,gainStamps,redeemGold,goldFactor} from "../src/utils/gold.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {printStock,purchaseTicket} from "../src/utils/shop.js";
import {createTokenState,pouchCapacity,acquireToken,onBossDefeated,resolveFullPouch} from "../src/utils/tokens.js";
import {TOKENS} from "../src/data/tokens.js";
import {creditMinigame,recordBalance} from "../src/utils/runLedger.js";

test("Tre timbri si riscuotono una volta e la matrice sale fino a ×8",()=>{
  let p={};
  for(const factor of [2,4,8,8]){
    while(! (p.goldStamps>=3))p={...p,goldStamps:gainStamps(p,{type:"ladro"})};
    assert.equal(gainStamps(p,{type:"boss"}),3);
    assert.equal(goldFactor(p),factor);
    assert.equal(ticketSettlement(50,"tredici",{player:p}).total,50*factor);
    assert.equal(ticketSettlement(0,"tredici",{player:p}).total,0);
    assert.equal(redeemGold(p,0),p);
    p=redeemGold(p,1);
    assert.equal(goldFactor(p),1);
    assert.equal(redeemGold(p,1),p);
  }
});
test("I timbri in eccesso si conservano e l’introduzione ne è esclusa",()=>{
  const player={goldStamps:gainStamps({goldStamps:2},{elite:true}),money:50};
  assert.equal(player.goldStamps,4);
  assert.equal(gainStamps(player,{type:"boss"}),4);
  assert.equal(ticketSettlement(10,"puzzle",{player,returnScreen:"introScratch"}).total,10);
  const end=creditMinigame(player,{id:"labirinto"},20);
  assert.equal(end.money,70);assert.equal(end.goldStamps,1);
});
test("Nessuna serie per rimborsi o incassi sotto il prezzo pagato",()=>{
  for(const prize of [30,50]){
    const result=ticketSettlement(prize,"tredici",{player:{consecutiveWins:2},paid:50});
    assert.equal(result.nextWins,0);assert.equal(result.total,prize);
  }
  assert.equal(ticketSettlement(50,"tredici",{player:{consecutiveWins:2},paid:45}).total,55);
});
test("Due stampe per tipo e nessun addebito oltre la scorta",()=>{
  const card={id:"tredici"};
  let p={money:200,scratchCards:[]};
  for(let i=0;i<2;i++)p=purchaseTicket(p,card,45);
  assert.equal(p.money,110);assert.equal(p.scratchCards[0].paid,45);
  assert.equal(purchaseTicket(p,card,45),p);
  assert.equal(printStock(p,"tredici"),0);
  assert.equal(printStock(p,"puzzle"),2);
  assert.equal(printStock({...p,boughtHere:{}},"tredici"),2);
});
test("Duelli con premio minimo e picco salvato dopo una spesa",()=>{
  assert.equal(combatFloor("ladro",0),12);
  assert.equal(combatFloor("miniboss",2),32);
  assert.equal(combatFloor("boss",3),40);
  const p=recordBalance({money:10},{money:260});
  assert.equal(recordBalance(p,{...p,money:60}).peakMoney,260);
});
test("Portapedine 3, 5 e 10, senza sovrascrivere la pedina equipaggiata",()=>{
  const pool=Object.keys(TOKENS).filter(id=>id!=="ottone"&&id!=="sorpresina");
  let s=createTokenState();
  for(const [biome,cap] of [[0,3],[1,5],[2,10]]){
    assert.equal(pouchCapacity(s),cap);
    while(s.pouch.length<cap){
      const r=acquireToken(s,pool.shift());
      assert.equal(r.outcome,"added");s=r.state;
    }
    assert.equal(acquireToken(s,pool[0]).outcome,"full");
    const result=onBossDefeated(s,{biome});
    assert.deepEqual(result.state.pouch,s.pouch);
    assert.equal(result.state.equipped,s.equipped);
    assert.equal(result.upgrade?.to,[5,10,undefined][biome]);
    s=result.state;
  }
  const id=pool.shift(),old=s.pouch[2];
  const r=resolveFullPouch(s,id,{choice:"equip",discardId:old});
  assert.equal(r.state.equipped,id);assert.equal(r.state.pouch.length,10);
  assert.ok(!r.state.pouch.includes(old));
});
