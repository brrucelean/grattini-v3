import test from "node:test";
import assert from "node:assert/strict";
import { canChangeScratchTool, creditLiveMinigame } from "../src/utils/ticketSession.js";
import { ticketSettlement } from "../src/utils/ticketPlay.js";
import { creditMinigame } from "../src/utils/runLedger.js";
import { MAX_ITEMS } from "../src/data/theme.js";

test("Un attrezzo usato non si posa prima dell'addebito e non si aggiunge dopo l'esito", () => {
  const card={id:"tredici"};
  const player={activeNail:0,nails:[{state:"sana"}]};
  const choice={card,nail:0,usedTool:true};
  assert.ok(canChangeScratchTool(null,card,player));
  assert.equal(canChangeScratchTool(choice,card,player),false);
  assert.equal(canChangeScratchTool({...choice,usedTool:false},card,player),false);
  assert.equal(canChangeScratchTool({...choice,settled:true},card,player),false);
  assert.ok(canChangeScratchTool(choice,{...card},player));
  assert.ok(canChangeScratchTool(choice,null,player));
});

test("Al cambio forzato di dito si può proteggere il sostituto solo a esito aperto", () => {
  const card={id:"portaFortuna"};
  const player={activeNail:1,nails:[{state:"morta"},{state:"sana"}]};
  const choice={card,nail:0,usedTool:false};
  assert.ok(canChangeScratchTool(choice,card,player));
  assert.equal(canChangeScratchTool({...choice,settled:true},card,player),false);
  assert.equal(canChangeScratchTool({...choice,usedTool:true},card,player),false);
  assert.equal(canChangeScratchTool({...choice,nail:1},card,player),false);
});

test("Minigiochi in diretta · un solo ×1,5, inventario limitato, penale senza debiti", () => {
  for (const id of ["labirinto","grattaCombina","mappaTesor0"]) {
    const player={money:40, items:[], streamerFollowers:2};
    const amount=ticketSettlement(20,id,{player,returnScreen:"streamerMap"}).total;
    const result=creditLiveMinigame(creditMinigame(player,{id},amount),20);
    assert.equal(result.money,70);
    assert.equal(result.lastWonPrize,30);
    assert.equal(result.grattedCards.at(-1).prize,30);
    assert.deepEqual(result.items,["clipVirale"]);
    assert.equal(result.streamerFollowers,4);
    const full=creditLiveMinigame({...player,items:Array(MAX_ITEMS).fill("cerotto")},8);
    assert.equal(full.items.length,MAX_ITEMS);
    assert.equal(full.streamerFollowers,3);
    const lost=creditLiveMinigame(player,0);
    assert.equal(lost.money,30);
    assert.equal(lost.streamerFollowers,3);
    assert.deepEqual(lost.items,[]);
    assert.equal(creditLiveMinigame({...player,money:3},0).money,0);
  }
});
