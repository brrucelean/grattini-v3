import test from "node:test";
import assert from "node:assert/strict";
import { CARD_TYPES } from "../src/data/cards.js";
import { VICES, drawVices, pickVice } from "../src/utils/vices.js";
import { viceHint } from "../src/utils/viceHints.js";
import { ticketSettlement } from "../src/utils/ticketPlay.js";
import { localPrize } from "../src/utils/ticketBeats.js";

const get=id=>VICES.find(v=>v.id===id);
const resti={vices:[get("resti")]};

test("Spiccioli · 4 biglietti favoriti, 11 invariati e 2 penalizzati, anche con sconti",()=>{
  const grouped={plus:[],neutral:[],minus:[]};
  for(const card of CARD_TYPES){
    const {total}=ticketSettlement(24,card.id,{player:resti,paid:3});
    assert.ok([30,24,18].includes(total));
    grouped[total>24?"plus":total===24?"neutral":"minus"].push(card.id);
  }
  assert.deepEqual(grouped.plus,["fortunaFlash","setteEMezzo","portaFortuna","fintoMilionario"]);
  assert.deepEqual(grouped.minus,["tredici","maledetto"]);
  assert.equal(grouped.neutral.length,11);
});

test("Spiccioli · cap esplicito, niente falsa moltiplicazione o bonus sulle perdite",()=>{
  for (const [amount,expected] of [[0,0],[1,2],[5.99,11.98],[6,12],[6.01,12.01],[10,16],[46,52]]){
    const {total,steps}=ticketSettlement(amount,"fintoMilionario",{player:resti});
    assert.equal(total,expected);
    assert.equal(steps[0]?.rate,amount>0&&amount<=6?2:undefined);
  }
  assert.equal(ticketSettlement(10,"portaFortuna",{player:resti,returnScreen:"introScratch"}).total,10);
});

test("Spiccioli con A sangue e Oro · limite prima degli altri bonus",()=>{
  const p={vices:[get("resti"),get("rosso")],nails:[{state:"sanguinante"}],goldStamps:3};
  const {total,steps}=ticketSettlement(10,"portaFortuna",{player:p});
  assert.equal(total,64);
  assert.deepEqual(steps.map(s=>s.delta),[6,16,32]);
  const marcia=localPrize(20,{nailMult:.25}).prize;
  assert.equal(ticketSettlement(marcia,"puzzle",{player:{vices:[get("rosso")],nails:[{state:"marcia"}]}}).total,10);
});

test("Offerte · due opzioni valide per ogni combinazione di eredità e scelte dei primi boss",()=>{
  for(let mask=0;mask<2**VICES.length;mask++){
    const vices=VICES.filter((v,i)=>mask&(1<<i));
    const pool=VICES.length-vices.length;
    const viceOffers=drawVices({vices});
    assert.equal(new Set(viceOffers).size,Math.min(2,pool));
    for(const v of viceOffers){
      assert.ok(!vices.includes(v));
      assert.equal(pickVice({vices,viceOffers},v.id).vices.length,vices.length+1);
    }
    if(pool>2)assert.ok(viceOffers.some(v=>!["rosso","rito"].includes(v.id)));
  }
});

test("Le anteprime seguono la run, comprese le soglie della Fortuna e la riserva d’oro",()=>{
  assert.match(viceHint(get("rito"),{fortune:0,relics:[{effect:"minFortune1"}]}),/mano 2 .*attrezzo 1/);
  assert.match(viceHint(get("rito"),{fortune:5}),/mano 5 .*attrezzo 4/);
  assert.match(viceHint(get("scarto"),{goldStamps:4,goldRedeemed:2}),/×8 pronto/);
  assert.match(viceHint(get("scarto"),{goldStamps:1,goldRedeemed:1}),/1\/3.*×4/);
  assert.match(viceHint(get("rosso"),{nails:[{state:"morta"},{state:"sana"}]}),/Nessuna/);
  for(const v of VICES)assert.ok(viceHint(v,null));
});
