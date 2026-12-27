import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToString} from "react-dom/server";
import {useEventHandlers} from "../src/hooks/useEventHandlers.js";
import {useNodeHandlers} from "../src/hooks/useNodeHandlers.js";
import {useScratchHandlers} from "../src/hooks/useScratchHandlers.js";
import {bless, collectorQuote, sellToCollector, stallFor, winLiveBand} from "../src/utils/npcEncounters.js";
import {makeGrattatore} from "../src/data/items.js";

const run = () => ({
  nails:Array.from({length:5},()=>({state:"kawaii",smalto:3,cremaHP:2,scratchCount:1})),
  money:100, activeNail:0, scratchCards:[], grattatori:[], items:[], relics:[], consecutiveWins:0
});
function encounter(type,p = run()) {
  const noop=()=>{};
  const ctx = {
    player:p, currentNode:{type}, currentBiome:0, currentRow:4, sacrifice:{current:false},
    setScreen:s=>ctx.screen=s, setReturnScreen:s=>ctx.returnScreen=s, setSelectedCardIdx:noop,
    setCardSelectMode:noop, setScratchingCard:c=>ctx.scratchingCard=c,
    setItemFoundModal:m=>ctx.modal=m, setGameStats:noop, triggerNpcComment:noop,
    updatePlayer:f=>ctx.player=f(ctx.player), setPlayer:f=>ctx.player=f(ctx.player),
    isAlive:nails=>nails.some(n=>n.state!=="morta"), addLog:noop, unlockAchievement:noop, showItemFound:noop,
    giftFromNpc:npc=>{if(npc==="streamer")ctx.updatePlayer(winLiveBand)},
  };
  function Fixture(){
    Object.assign(ctx,useNodeHandlers(ctx));
    Object.assign(ctx,useEventHandlers(ctx));
    Object.assign(ctx,useScratchHandlers(ctx));
    return null;
  }
  ctx.render=()=>renderToString(createElement(Fixture));
  ctx.render();
  return ctx;
}

test("La gelosia termina la visita con una sola ricevuta e senza smalto fantasma",()=>{
  const ctx=encounter("anziana");
  ctx.handleEventChoice("anzianaStrappaGelosia");
  assert.equal(ctx.screen,"map");
  assert.equal(ctx.sacrifice.current,true);
  assert.equal(ctx.modal.buttonLabel,"Ahia");
  assert.equal(ctx.player.anzianaVisits,1);
  assert.equal(ctx.player.activeNail,2);
  assert.deepEqual(ctx.player.nails.map(n=>n.smalto),[0,0,3,3,3]);
  assert.deepEqual(ctx.player.nails.map(n=>n.cremaHP),[0,0,2,2,2]);
});

test("Il Sacerdote accredita le protezioni anche con tutte le dita già smaltate",()=>{
  const p=run();
  p.nails[0].smalto=7;
  p.nails[1].state="morta";
  p.nails[4].smalto=1;
  const next=bless(p,"dona15");
  assert.equal(next.money,85);
  assert.equal(next.fortune,2);
  assert.equal(next.fortuneTurns,5);
  assert.deepEqual(next.nails.map(n=>n.smalto),[7,3,6,3,4]);
  const all=bless(next,"dona30");
  assert.equal(all.money,55);
  assert.deepEqual(all.nails.map(n=>n.smalto),[10,3,9,6,7]);
  const broke={...p,money:4};
  assert.equal(bless(broke,"dona5"),broke);
});

test("Quattro visite al Mendicante cambiano la merce anche se si esce senza comprare",()=>{
  const ctx=encounter("mendicante");
  const offers=new Set();
  for(let i=0;i<4;i++){
    ctx.enterNode();
    ctx.render();
    offers.add(stallFor(ctx.player).offers.map(o=>o.id).sort().join(","));
    if(i===3) ctx.handleEventChoice("stall_guantoBoss");
    else ctx.handleEventChoice("leave");
  }
  assert.equal(offers.size,4);
  assert.equal(ctx.player.grattatori[0].id,"guantoBoss");
  assert.equal(ctx.player.money,45);
});

test("Al Guantaio restano €20 e un'unghia come costo del baratto",()=>{
  const ctx=encounter("guantaio");
  ctx.handleEventChoice("barattoGuantoBoss");
  assert.equal(ctx.player.money,80);
  assert.equal(ctx.player.activeNail,1);
  assert.equal(ctx.player.grattatori[0].id,"guantoBoss");
});

test("Il Bambino ricorda le copie singole tra visite e paga il triplo solo su nuove serie",()=>{
  const c={typeId:"miliardario",tier:3,isWinner:true};
  const p={...run(),grattedCards:[c,c]};
  assert.equal(collectorQuote(p).total,60);
  assert.equal(sellToCollector(p,false,()=>true).paid,160);
  const first=sellToCollector(p,true,()=>false);
  assert.equal(first.paid,50);
  const second=sellToCollector({...p,...first},false,()=>true);
  assert.equal(second.paid,10);
  assert.equal(second.rare,0);
  assert.equal(second.grattedCards.length,0);
  assert.equal(collectorQuote(p,[{...c,isWinner:false},c]).total,55);
});

test("Lo Streamer non lascia una copia in tasca se il Guanto impedisce la diretta",()=>{
  const ctx=encounter("streamer",{...run(),equippedGrattatore:makeGrattatore("guantoBoss")});
  ctx.handleEventChoice("streamerGift");
  assert.equal(ctx.player.scratchCards.length,0);
  assert.match(ctx.modal.name,/Guanto da BOSS/);
});

for(const win of [true,false])test("Il regalo in diretta rientra in mappa dopo "+(win?"la vincita":"la perdita"),async()=>{
  const ctx=encounter("streamer");
  ctx.handleEventChoice("streamerGift");
  assert.equal(ctx.screen,"scratch");
  assert.equal(ctx.returnScreen,"streamerMap");
  assert.equal(ctx.scratchingCard.id,"portaFortuna");
  assert.equal(ctx.player.scratchCards[0],ctx.scratchingCard);
  ctx.render();
  ctx.handleScratchDone({win,prize:win?10:0});
  assert.equal(ctx.player.money,win?115:90);
  assert.equal(ctx.player.grattatori.length,win?1:0);
  if(win)assert.equal(winLiveBand(ctx.player),ctx.player);
  assert.equal(ctx.player.scratchCards.length,0);
  await new Promise(resolve=>setTimeout(resolve,130));
  assert.equal(ctx.screen,"map");
});

test("Album · scelta parziale, doppioni, offerte alla visita successiva",()=>{
  const c={typeId:"puzzle",tier:2,isWinner:false};
  const w={...c,isWinner:true};
  const p={grattedCards:[c,c,w]};
  const first=sellToCollector(p,[0,2,2,80,-1],()=>false);
  assert.equal(first.paid,22);
  assert.deepEqual(first.grattedCards,[c]);
  assert.deepEqual(first.collectorAlbum,["puzzle"]);
  const second=sellToCollector(first,[0],()=>true);
  assert.equal(second.paid,2);
  assert.equal(second.rare,0);
  assert.equal(sellToCollector(first,[],()=>true),null);
  assert.equal(p.grattedCards.length,3);
});
