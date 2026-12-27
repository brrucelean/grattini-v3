import test from "node:test";
import assert from "node:assert/strict";
import {buttonPrize} from "../src/utils/grattatore.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";

test("Il Bottone non crea vincite e aggiunge almeno un euro sui piccoli premi",()=>{
  assert.equal(buttonPrize(0),0);
  assert.equal(buttonPrize(1),2);
  assert.equal(buttonPrize(2),3);
  assert.equal(buttonPrize(3),4);
  assert.equal(buttonPrize(50),60);
});

test("Il bonus del Bottone si applica prima dei timbri e funziona anche sui minigiochi",()=>{
  for(const id of ["fortunaFlash","labirinto","grattaCombina","mappaTesor0"]){
    const player={goldStamps:3,goldRedeemed:0};
    assert.equal(ticketSettlement(buttonPrize(2),id,{player}).total,6);
    assert.equal(ticketSettlement(buttonPrize(0),id,{player}).total,0);
  }
});
