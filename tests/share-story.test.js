import test from "node:test";
import assert from "node:assert/strict";
import {endStory,PLAY_URL} from "../src/components/desk/storyReceipt.js";

test("Scontrino condiviso di fine corsa con picco reale e senza dati privati",()=>{
  const story=endStory({
    stats:{cardsScratched:21,combatsWon:3,combosFired:0,bestPrize:220.5,private:"profilo-segreto"},
    cause:"Hai consumato l’ultima unghia.",district:"Tabacchitalia Nord",peak:382.2
  });
  assert.equal(story.amount,"€382,20");
  assert.equal(story.value,"Tabacchitalia Nord");
  assert.deepEqual(story.rows.map(([,v])=>v),["21","3","0","€220,50"]);
  assert.ok(!JSON.stringify(story).includes("profilo-segreto"));
  assert.equal(PLAY_URL,"https://brrucelean.github.io/grattini-v3/");
});
test("Scontrino condiviso di vittoria usa il saldo e le unghie del riepilogo",()=>{
  const story=endStory({
    stats:[["DUELLI VINTI",3],["MIGLIOR PREMIO","€34.25"],["BIGLIETTI GRATTATI",7],["COMBO",4],["UNGHIE VIVE","3/6"]],
    balance:3120.35,title:"RE DEI GRATTINI"
  });
  assert.equal(story.amount,"€3120,35");
  assert.equal(story.value,"3/6");
  assert.deepEqual(story.rows.map(([,v])=>v),["7","3","4","€34,25"]);
});
