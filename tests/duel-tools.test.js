import test from "node:test";
import assert from "node:assert/strict";
import { GRATTATORE_DEFS,makeGrattatore } from "../src/data/items.js";
import { combatToolAllowed,duelToolUse,spendCommittedDuelGear,COMBAT_ONLY_EFFECTS } from "../src/utils/grattatore.js";

test("I grattatori da biglietto non si consumano né proteggono sul tavolo dei duelli",()=>{
  for(const id of Object.keys(GRATTATORE_DEFS)){
    const g=makeGrattatore(id);
    if(COMBAT_ONLY_EFFECTS.has(g.effect))continue;
    for(const isBoss of [false,true]){
      assert.equal(combatToolAllowed(g,isBoss),false,id);
      assert.equal(duelToolUse(g,{isBoss,attack:true,perfectParry:true}),null,id);
    }
  }
});

test("Il Guanto da Boss non è uno scudo gratuito sui nemici normali",()=>{
  const glove=makeGrattatore("guantoBoss");
  assert.equal(duelToolUse(glove),null);
  assert.equal(duelToolUse(glove,{isBoss:true}),"duel");
  assert.equal(duelToolUse(makeGrattatore("fasciaPolso")),"duel");
});

test("Solo un Attacco col Coltello e la parata automatica col Guanto di Ferro evitano l’usura",()=>{
  const knife=makeGrattatore("coltelloAffilato"),glove=makeGrattatore("guantoFerro");
  assert.equal(duelToolUse(knife,{attack:true}),"card");
  assert.equal(duelToolUse(knife,{perfectParry:true}),null);
  assert.equal(duelToolUse(glove,{perfectParry:true}),"card");
  assert.equal(duelToolUse(glove,{attack:true}),null);
  assert.equal(duelToolUse(null,{attack:true}),null);
});

test("Cambiare mano a fine scontro non salva la Fascia né brucia il grattatore successivo",()=>{
  const band=makeGrattatore("fasciaPolso"),coin=makeGrattatore("moneta_oro");
  const p={grattatori:[band,coin],equippedGrattatore:{...coin,inventoryIdx:1}};
  const used={...band,inventoryIdx:0};
  const next=spendCommittedDuelGear(p,used,false);
  assert.deepEqual(next.grattatori,[coin]);
  assert.deepEqual(next.equippedGrattatore,{...coin,inventoryIdx:0});
  assert.equal(spendCommittedDuelGear(next,used,false),next);
  assert.equal(spendCommittedDuelGear(p,null,false),p);
});

test("Guanto potenziato e usi residui coincidono nella mano e nello zaino",()=>{
  const glove={...makeGrattatore("guantoBoss"),usesLeft:3};
  const p={grattatori:[glove],equippedGrattatore:{...glove,inventoryIdx:0}};
  const used=p.equippedGrattatore;
  assert.equal(spendCommittedDuelGear(p,used,false),p);
  const next=spendCommittedDuelGear(p,used,true);
  assert.equal(next.grattatori[0].usesLeft,2);
  assert.equal(next.equippedGrattatore.usesLeft,2);
});
