import test from "node:test";
import assert from "node:assert/strict";
import {CARD_TYPES,ticketGuide,waivedFee} from "../src/data/cards.js";

test("Carmelo copre gli addebiti solo sui suoi omaggi",()=>{
  const fees=CARD_TYPES.filter(c=>c.malus?.type==="payExtra");
  assert.equal(fees.length,2);
  for(const card of fees){
    assert.equal(waivedFee(card,true),true);
    assert.equal(waivedFee(card,false),false);
    assert.doesNotMatch(ticketGuide(card,{intro:true}).risk,/€|costa/);
    assert.ok(ticketGuide(card).risk.includes("€"+card.malus.amount));
  }
});
test("Gli omaggi mantengono il rischio per le unghie",()=>{
  const puzzle=CARD_TYPES.find(c=>c.id==="puzzle");
  assert.equal(waivedFee(puzzle,true),false);
  assert.match(ticketGuide(puzzle,{intro:true}).risk,/1 danno/);
  assert.match(ticketGuide(puzzle).risk,/1 o 2/);
});
