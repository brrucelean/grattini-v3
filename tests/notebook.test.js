import test from "node:test";
import assert from "node:assert/strict";
import {recipes,findPair,preparePair,hasPart} from "../src/utils/crafting.js";
import {ticketPairs,notePairs} from "../src/utils/ticketSynergies.js";
import {applySmoke,smokePreview} from "../src/utils/fortune.js";
import {makeGrattatore,GRATTATORE_DEFS,RELIC_DEFS} from "../src/data/items.js";
import {createTokenState} from "../src/utils/tokens.js";

test("Le otto ricette funzionano in entrambi gli ordini e non consumano materiali se manca un pezzo",()=>{
  assert.equal(recipes.length,8);
  for(const r of recipes){
    assert.equal(findPair([...r.parts].reverse()),r);
    const tools=r.parts.filter(id=>GRATTATORE_DEFS[id]).map(id=>makeGrattatore(id));
    const spare=makeGrattatore("moneta_argento");
    const p={items:r.parts.filter(id=>!GRATTATORE_DEFS[id]),grattatori:[...tools,spare],
      equippedGrattatore:{...spare,inventoryIdx:tools.length}};
    const next=preparePair(p,r.id);
    assert.ok(hasPart(next,r.id),r.id);
    assert.deepEqual(next.knownRecipes,[r.id]);
    assert.equal(next.grattatori[next.equippedGrattatore.inventoryIdx],spare);
    assert.equal(preparePair(next,r.id),next);
    for(const id of r.parts){
      assert.ok(hasPart(p,id));
      assert.ok(!hasPart(next,id));
    }
  }
});

test("Ogni abbinamento resta annotato dopo aver posato l'attrezzo, senza duplicati",()=>{
  assert.equal(ticketPairs.length,7);
  for(const pair of ticketPairs){
    const p={tokens:{...createTokenState(),equipped:pair.token||"ottone"},
      grattatori:[makeGrattatore(pair.tools[0])],relics:pair.relic?Object.values(RELIC_DEFS).filter(r=>r.effect===pair.relic):[]};
    const next=notePairs(p);
    assert.ok(next.knownPairs?.includes(pair.id),pair.id);
    assert.equal(notePairs(next),next);
    assert.equal(notePairs({...next,grattatori:[]}).knownPairs,next.knownPairs);
    assert.equal(notePairs({...p,godMode:true}).knownPairs,undefined);
  }
});

test("Il fumo distingue le sovrapposizioni e conta insieme le fumate per un solo malus",()=>{
  const a="sigaretta",b="sigarettaErba";
  let p=applySmoke({},a);
  assert.equal(smokePreview(p,a).overlap,true);
  assert.equal(smokePreview(p,b).overlap,false);
  assert.equal(smokePreview({...p,sigarettaTicks:0},a).overlap,false);
  for(const id of [b,a,b])p=applySmoke(p,id);
  const fifth=applySmoke(p,a);
  assert.equal(fifth.fortune,p.fortune-5);
  assert.equal(smokePreview(fifth,b).fifth,false);
  assert.equal(applySmoke(fifth,b).fortune,fifth.fortune+2);
});
