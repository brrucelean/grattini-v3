import test from "node:test";
import assert from "node:assert/strict";
import {localPrize,winSequence,openChances} from "../src/utils/ticketBeats.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {buttonPrize} from "../src/utils/grattatore.js";
import {lastTicket,readyTill} from "../src/utils/showcase.js";
import {matchWinSymbol} from "../src/utils/card.js";

test("Ultima grattata · stessa attesa per esiti opposti e nessuna lettura della casella nascosta",()=>{
  const a=lastTicket(true),b=lastTicket(false);
  const close=openChances(a.cells,a.matchNeeded);
  assert.deepEqual(close,openChances(b.cells,b.matchNeeded));
  assert.deepEqual([...close.lit],[0,4]);
  assert.deepEqual(close.targets,["🔧"]);
  assert.equal(close.last,8);
  for(const c of [a,b]){
    assert.equal(matchWinSymbol(c.cells,c.matchNeeded),null);
    c.cells[8].scratched=true;
    assert.equal(matchWinSymbol(c.cells,c.matchNeeded),c.isWinner?"🔧":null);
  }
  assert.equal(openChances([{scratched:false,get symbol(){throw Error("coperta")}}],3).last,0);
});
test("Tutte le coppie che possono usare lo stesso jolly. Esclusi gli oggetti e le trappole",()=>{
  const cells=["A","A","B","B"].map(symbol=>({symbol,scratched:true}));
  cells.push({scratched:true,isJolly:true},{scratched:true,symbol:"A",isTrap:true},{scratched:true,symbol:"B",isItem:true},{scratched:false});
  assert.deepEqual(openChances(cells,4).targets,["A","B"]);
  assert.equal(openChances(cells,4).lit.size,5);
  assert.equal(openChances([{scratched:true,symbol:"A"},{scratched:false},{scratched:false}],2).targets.length,0);
});
test("Scenario · i quattro passaggi finiscono a 1760, l'intro conserva solo quelli locali",()=>{
  const player=readyTill({grattatori:[],nails:[{}]});
  const local=localPrize(50,{nailMult:2,tool:player.equippedGrattatore,maneki:true});
  const pay=ticketSettlement(local.prize,"jackpotMix",{player});
  assert.deepEqual(winSequence(local,pay).map(b=>b.to),[100,200,220,1760]);
  assert.equal(pay.total,1760);
  assert.equal(ticketSettlement(local.prize,"jackpotMix",{player,returnScreen:"introScratch"}).total,220);
});
test("Premi al centesimo con impianti, unghia, grattatore, timbri, serie e malus",()=>{
  for(const base of [.5,1,2,3,7,10,19,51,65,122,630,1500]){
    for(const nailMult of [.25,.4,1,2,2.5,3]){
      for(const [implant,k] of [[null,1],["sacra",3],["oro",1.5],["plastica",.5]]){
        for(const [effect,factor] of [[null,1],["quadPrize",4],["doublePrize",2],["x5teleport",5],["bonusChance",1]]){
          for(const maneki of [false,true]){
            const local=localPrize(base,{nailMult,foot:nailMult===3,implant,tool:{effect,name:"Test"},maneki});
            const raw=Math.round((nailMult===3?Math.min(base,500):base)*nailMult)*k*factor*(maneki?1.1:1);
            assert.equal(local.prize,Math.max(1,effect==="bonusChance"?buttonPrize(raw):Math.round(raw*100)/100));
            const settled=ticketSettlement(local.prize,"mahjong",{player:{consecutiveWins:2,grattaMania:true,grattaManiaTurns:2,counterSign:true,goldStamps:3,goldRedeemed:2}});
            let n=base;
            for(const step of winSequence(local,settled)){
              assert.equal(n,step.from);
              n=step.to;
            }
            assert.equal(n,settled.total);
          }
        }
      }
    }
  }
});

test("Il Poveraccio · il Maneki da dieci centesimi passa per la pedina neutra prima dell’Oro",()=>{
  const local=localPrize(1,{maneki:true});
  const player={goldStamps:3,tokens:{equipped:"ottone",counters:{}}};
  const settled=ticketSettlement(local.prize,"fortunaFlash",{player,paid:.5});
  assert.equal(settled.total,2.2);
  assert.deepEqual(winSequence(local,settled).map(b=>[b.label,b.from,b.to]),[["Maneki Neko",1,1.1],["Oro",1.1,2.2]]);
});
test("La Ruota · Marcia al 25% poi Maneki al 10% lasciano 5,50 su 20",()=>{
  const local=localPrize(20,{nailMult:.25,nailName:"Marcia",maneki:true});
  assert.deepEqual(local.steps.map(b=>b.to),[5,5.5]);
  assert.equal(local.prize,5.5);
});
