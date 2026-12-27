import test from "node:test";
import assert from "node:assert/strict";
import {ticketPair,settleDraw,bisWithPair} from "../src/utils/ticketSynergies.js";
import {ticketExtras,creditExtras,petalsPerLoss} from "../src/utils/ticketExtras.js";
import {getStatusChips} from "../src/components/shell/statusChips.js";
import {RELIC_DEFS,makeGrattatore} from "../src/data/items.js";
import {MAX_ITEMS} from "../src/data/theme.js";
import {createTokenState} from "../src/utils/tokens.js";
import {CARD_TYPES} from "../src/data/cards.js";
import {spendGrattatoreUse} from "../src/utils/grattatore.js";

const card=id=>{
  const c=CARD_TYPES.find(c=>c.id===id);
  return {...c,paid:c.cost};
};
function setup(tool,token="ottone",relic){
  const g=makeGrattatore(tool);
  return {money:150,fortune:0,items:[],nails:[],grattatori:[g],equippedGrattatore:{...g,inventoryIdx:0},
    tokens:{...createTokenState(),equipped:token},relics:relic?[{id:relic,...RELIC_DEFS[relic]}]:[]};
}

test("Rammendo usa la pedina della tappa e mette un solo Cerotto nello zaino dopo il consumo",()=>{
  const p=setup("bottone"),c=card("puzzle");
  const extra=ticketExtras(p,c,0);
  assert.equal(extra.patch,true);
  assert.deepEqual(p.items,[]);
  const done=creditExtras(spendGrattatoreUse(p),extra);
  assert.deepEqual(done.items,["cerotto"]);
  assert.equal(done.equippedGrattatore,null);
  assert.equal(done.money,p.money);
  assert.ok(!ticketExtras(p,c,10).patch);
  assert.ok(!ticketExtras(p,{...c,paid:4.99},0).patch);
  p.items=Array(MAX_ITEMS).fill("cerotto");
  assert.ok(!ticketExtras(p,c,0).patch);
  assert.equal(creditExtras(p,extra).items.length,MAX_ITEMS);
  p.tokens.snapshot={tokenId:"retino"};
  assert.equal(ticketPair(p,c),null);
  p.tokens.snapshot={tokenId:"ottone"};
  p.tokens.equipped="retino";
  assert.equal(ticketPair(p,c).id,"rammendo");
  p.tokens.counters.tilt=1;
  assert.equal(ticketPair(p,c),null);
});

test("Serra tascabile usa la Fortuna reale e un unico rimborso, con il tetto di quattro petali",()=>{
  const p={...setup("unghiaFinta","ottone","cornetto"),petals:3};
  assert.equal(petalsPerLoss(p),2);
  const c=card("turistaPerSempre");
  const out=ticketExtras(p,c,0);
  assert.equal(out.refund,25);assert.equal(out.petals,1);
  const paid=creditExtras(p,out);
  assert.equal(paid.money,175);
  assert.equal(paid.petals,1);
  assert.equal(petalsPerLoss({...p,fortune:4}),4);
  assert.equal(petalsPerLoss({...p,relics:[],pledge:{relic:p.relics[0]}}),0);
  assert.equal(petalsPerLoss({...p,equippedGrattatore:null}),1);
  assert.ok(!ticketExtras(p,c,30).refund);
});

test("Lato B anticipa il Bis solo se manca un simbolo. Il prezzo non cambia",()=>{
  const p=setup("discoRotto","retino"),c=card("puzzle");
  const pair=ticketPair(p,c);
  assert.equal(pair.id,"latoB");
  for(const n of [1,2,3,4,5])assert.equal(bisWithPair(c,p.equippedGrattatore,n,["x"],pair),5);
  for(const n of [0,6])assert.equal(bisWithPair(c,p.equippedGrattatore,n,["x"],pair),0);
  assert.equal(bisWithPair(c,p.equippedGrattatore,5,[],pair),0);
  assert.equal(bisWithPair(c,p.equippedGrattatore,5,["x"],null),0);
  for(const id of ["fintoMilionario","boccaDrago","setteEMezzo","grattaCombina","fortunaFlash"])
    assert.equal(ticketPair(p,card(id)),null);
});

test("Carta bruciata scarta il primo sballo. Il secondo si paga e il 7½ esatto resta valido",()=>{
  for(const id of ["ditale","bottone"]){
    const p=setup(id,"ottone","dadoTruccato"),c=card("setteEMezzo");
    const pair=ticketPair(p,c);
    assert.equal(pair.id,"bruciata");
    assert.deepEqual(settleDraw(6,3,pair,false),{sum:6,burn:true});
    assert.deepEqual(settleDraw(6,3,pair,true),{sum:9,burn:false});
    assert.deepEqual(settleDraw(7,.5,pair,false),{sum:7.5,burn:false});
    assert.deepEqual(settleDraw(7,1,null,false),{sum:8,burn:false});
    assert.equal(ticketPair(p,{...c,sureWin:true}),null);
    const bare={...p,equippedGrattatore:null};
    const hint=ticketPair(bare,c,{hint:true});
    assert.equal(hint.active,false);
    assert.equal(settleDraw(6,3,hint,false).sum,9);
    assert.ok(getStatusChips(bare).some(ch=>ch.key==="pair-bruciata"&&ch.openInventory));
    assert.ok(getStatusChips(p).some(ch=>ch.key==="pair-bruciata"&&ch.active));
  }
});

test("Nessuna coppia su regali, contrabbando, rinunce, falsi e grattatori esauriti",()=>{
  for(const [p,c] of [
    [setup("bottone"),card("puzzle")],
    [setup("unghiaFinta","ottone","cornetto"),card("turistaPerSempre")],
    [setup("bottone","ottone","dadoTruccato"),card("setteEMezzo")],
    [setup("discoRotto","retino"),card("puzzle")],
  ]){
    for(const flags of [{intro:true},{abandoned:true}]){
      assert.equal(ticketPair(p,c,flags),null);
      assert.deepEqual(ticketExtras(p,c,0,flags).lines,[]);
    }
    for(const delta of [{paid:0},{bluffCard:true},{isContrabbando:true}]){
      assert.equal(ticketPair(p,{...c,...delta}),null);
      assert.deepEqual(ticketExtras(p,{...c,...delta},0).lines,[]);
    }
    assert.equal(ticketPair({...p,equippedGrattatore:{...p.equippedGrattatore,usesLeft:0}},c),null);
  }
});
