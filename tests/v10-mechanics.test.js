import test from "node:test";
import assert from "node:assert/strict";
import {makeGrattatore} from "../src/data/items.js";
import {MAX_ITEMS} from "../src/data/theme.js";
import {findPair,preparePair, buyHerb, recipes, recipeBlock} from "../src/utils/crafting.js";
import {maniaFactor, chooseMania, finishMania} from "../src/utils/mania.js";
import {ticketExtras, creditExtras, tickSmoke, petalsPerLoss} from "../src/utils/ticketExtras.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {creditMinigame, recordBalance} from "../src/utils/runLedger.js";
import {purchaseTicket} from "../src/utils/shop.js";
import {spendGrattatoreUse} from "../src/utils/grattatore.js";
import {creditLiveMinigame} from "../src/utils/ticketSession.js";

function player(overrides = {}) {
  return {
    items:[], grattatori:[], equippedGrattatore:null, scratchCards:[], money:10,
    activeNail:0, nails:[{state:"sana"},{state:"sana"}], ...overrides
  };
}

test("Erba, centesimi, disponibilità e consumo di una sola coppia alla volta", () => {
  const full=player({items:Array(MAX_ITEMS).fill("sigaretta")});
  assert.equal(buyHerb(full),full);
  const low=player({money:7.99});
  assert.equal(buyHerb(low),low);
  const p=player({items:["sigaretta","sigaretta"],money:8.09});
  const q=buyHerb(p);
  assert.equal(q.money,.09);
  assert.equal(q.items.at(-1),"erba");
  assert.equal(preparePair(p,"sigarettaErba"),p);
  const result=preparePair(q,"sigarettaErba");
  assert.deepEqual(result.items,["sigarettaErba","sigaretta"]);
  assert.equal(result.money,.09);
  assert.equal(result.erbaTicks,undefined);
  assert.equal(preparePair(result,"sigarettaErba"),result);
  assert.deepEqual(p.items,["sigaretta","sigaretta"]);
});

test("Il Ditale resta nello zaino. Il grattatore in uso rimane quello giusto dopo ogni riordino",()=>{
  for (const ids of [["bullone","bottone","unghiaFinta"],["bottone","bullone","unghiaFinta"],["unghiaFinta","bullone","bottone"]]){
    const tools=ids.map(makeGrattatore);
    const idx=ids.indexOf("unghiaFinta");
    const p=player({items:["cerotto"],grattatori:tools,equippedGrattatore:{...tools[idx],inventoryIdx:idx}});
    const q=preparePair(p,"ditale");
    assert.equal(q.grattatori[0].id,"ditale");
    assert.equal(q.grattatori[0].usesLeft,2);
    assert.deepEqual(q.items,[]);
    assert.equal(q.grattatori[q.equippedGrattatore.inventoryIdx].id,"unghiaFinta");
    const spent=spendGrattatoreUse(q);
    assert.equal(spent.grattatori[spent.equippedGrattatore.inventoryIdx].usesLeft,2);
    assert.equal(spent.grattatori[0].usesLeft,2);
    assert.equal(p.grattatori[idx].usesLeft,3);
  }
  const b=makeGrattatore("bottone");
  const p=player({items:["cerotto"],grattatori:[b],equippedGrattatore:{...b,inventoryIdx:0}});
  assert.equal(preparePair(p,"ditale").equippedGrattatore,null);
});

test("Una ricetta priva di pezzi è atomica. Il Cerotto usato nella Benda non è riutilizzabile",()=>{
  const p=player({items:["cremaRinforzante","cerotto"],grattatori:[makeGrattatore("bottone")]});
  assert.equal(preparePair(p,"unknown"),p);
  const q=preparePair(p,"benda");
  assert.deepEqual(q.items,["benda"]);
  assert.deepEqual(q.nails,p.nails);
  assert.equal(preparePair(q,"ditale"),q);
  assert.ok(recipes.every(r=>recipeBlock(q,r)));
});

test("La Febbre si ferma a 5 se non c'è ancora stato un profitto, non cresce abbandonando",()=>{
  let p=player();
  for(let i=0;i<9;i++)p=finishMania(p);
  assert.equal(p.fever,5);
  assert.equal(p.maniaOffer,null);
  assert.equal(finishMania(p,{abandoned:true,profit:true}),p);
  p=finishMania(p,{profit:true});
  assert.equal(p.maniaOffer,0);
  assert.equal(maniaFactor(p),1);
  const declined=chooseMania({...p,consecutiveWins:4},false);
  assert.equal(declined.consecutiveWins,0);
  assert.equal(declined.money,p.money);
  assert.equal(declined.fever,0);
  assert.equal(chooseMania(declined,true),declined);
});

test("GrattaMania paga soltanto sul biglietto accettato, poi propone il successivo fino a ×4",()=>{
  let p=player();
  for(let i=0;i<3;i++)p=finishMania(p,{profit:true});
  for (const factor of [2,3,4]){
    assert.equal(p.maniaOffer,factor-2);
    p=chooseMania(p,true);
    assert.equal(maniaFactor(p),factor);
    assert.equal(ticketSettlement(10,"fortunaFlash",{player:p}).total,10*factor);
    assert.equal(ticketSettlement(10,"fortunaFlash",{player:p,returnScreen:"introScratch"}).total,10);
    p=finishMania(p,{profit:true},(n,amount)=>({...n,damage:amount}));
    assert.equal(p.nails[0].damage,factor-1);
    assert.equal(maniaFactor(p),1);
  }
  assert.equal(p.maniaOffer,null);
  assert.equal(p.fever,0);
});

test("Patto ×4 con abbandono e ×3 con lavaggio. Il danno non passa al secondo dito",()=>{
  for(const [step,opts] of [[2,{abandoned:true}],[1,{wash:true}]]){
    const p=chooseMania(player({maniaOffer:step}),true);
    const q=finishMania(p,opts,(n,damage)=>({...n,state:"morta",damage}));
    assert.equal(q.nails[0].damage,step+1);
    assert.deepEqual(q.nails[1],p.nails[1]);
    assert.equal(q.activeNail,1);
    assert.equal(q.fever,0);
    assert.equal(q.maniaOffer,null);
  }
});

test("A 4 petali il prezzo scontato torna nel saldo, ma non diventa premio o vincita",()=>{
  const p=player({fortune:1,petals:3,clipViraleActive:true,goldStamps:3,goldRedeemed:2});
  const q=recordBalance(p,purchaseTicket(p,{id:"fortunaFlash"},.45));
  const card=q.scratchCards[0];
  const extra=ticketExtras(q,card,0);
  assert.equal(extra.refund,.45);
  assert.match(extra.lines[0],/Grazie alla Fortuna/u);
  const settled=recordBalance(q,creditExtras(creditMinigame(q,card,0),extra));
  assert.equal(settled.money,p.money);
  assert.equal(settled.runLedger.moneySpent,.45);
  assert.equal(settled.runLedger.moneyEarned,.45);
  assert.equal(settled.petals,0);
  assert.equal(settled.lastWonPrize,0);
  assert.equal(settled.grattedCards[0].isWinner,false);
  assert.equal(settled.goldStamps,3);
  assert.ok(settled.clipViraleActive);
  assert.equal(ticketSettlement(2,card.id,{player:settled}).total,32);
});

test("Niente rimborso su falsi, omaggi, rinunce, intro e biglietti vincenti. Tetto €25 e resto dei petali",()=>{
  const p=player({fortune:7,petals:3});
  const card={id:"tredici",paid:80};
  const e=ticketExtras(p,card,0);
  assert.equal(e.refund,25);
  assert.equal(e.petals,3);
  for(const [data,prize,flags] of [[{paid:0},0], [{isContrabbando:true},0],[{bluffCard:true},0],[{},0,{abandoned:true}],[{},0,{intro:true}],[{},1]]){
    const result=ticketExtras(p,{...card,...data},prize,flags);
    assert.equal(result.refund,undefined);
    assert.equal(result.petals,undefined);
  }
  assert.equal(petalsPerLoss(player({fortune:-4})),0);
  assert.equal(petalsPerLoss(player({fortune:-4,relics:[{effect:"minFortune1"}]})),1);
  assert.ok(ticketExtras(p,{...card,fortuneHelped:true},10).lines.some(l=>l.includes("Grazie alla Fortuna")));
});

test("In diretta la penalità viene prima del rimborso, la perdita resta una perdita",()=>{
  const p=player({money:6.25,fortune:1,petals:3});
  const card={id:"labirinto",paid:15};
  const q=creditExtras(creditLiveMinigame(creditMinigame(p,card,0),0),ticketExtras(p,card,0));
  assert.equal(q.money,15);
  assert.equal(q.lastWonPrize,0);
  assert.equal(q.items.length,0);
});

test("Fumo, precedenza al Pollice Verde e niente resurrezione su scadenza simultanea",()=>{
  const p=player({sigarettaTicks:1,erbaTicks:1});
  const q=tickSmoke(p);
  assert.equal(q.nails[0].state,"polliceVerde");
  assert.equal(q.sigarettaTicks+q.erbaTicks,0);
  assert.equal(tickSmoke(q),q);
  assert.equal(tickSmoke({...p,nails:[{state:"morta"}]}).nails[0].state,"morta");
});

test("Scaramanzia usa lo stato attuale dell'attrezzo. Con Carta straccia, petali e timbro si sommano",()=>{
  const p=player({vices:[{id:"rito"},{id:"scarto"}],petals:2,goldStamps:2});
  const tool=makeGrattatore("bottone");
  const held={...p,equippedGrattatore:{...tool,inventoryIdx:0},grattatori:[tool]};
  assert.equal(petalsPerLoss(p),2);
  assert.equal(petalsPerLoss(held),0);
  assert.equal(ticketExtras(p,{paid:4.99},0).stamp,undefined);
  assert.equal(ticketExtras(p,{paid:5},0,{abandoned:true}).stamp,undefined);
  const card={id:"puzzle",paid:5};
  const e=ticketExtras(p,card,0);
  const q=creditExtras(p,e);
  assert.equal(q.money,15);
  assert.equal(q.petals,0);
  assert.equal(q.goldStamps,3);
  assert.equal(ticketExtras(q,card,0).stamp,undefined);
  assert.equal(ticketSettlement(10,card.id,{player:q}).total,20);
});

test("Con due vizi, Mania e Oro il totale di cassa è ancora la somma delle righe dello scontrino",()=>{
  const p=player({vices:[{id:"rosso"},{id:"resti"}],nails:[{state:"sanguinante"}],
    grattaMania:true,grattaManiaTurns:2,goldStamps:3,goldRedeemed:1,clipViraleActive:true});
  const result=ticketSettlement(2,"fortunaFlash",{player:p});
  assert.equal(result.total,2*2*2*4*4*2);
  assert.equal(result.total,result.steps.reduce((n,step)=>n+step.delta,2));
  assert.equal(ticketSettlement(2,"fortunaFlash",{player:{...p,equippedGrattatore:makeGrattatore("bottone")}}).total,result.total/2);
});

import {VICES,drawVices,pickVice,viceAttack,viceCounter} from "../src/utils/vices.js";
test("Vizi · due diverse proposte per incontro, nessuna duplicazione, scelta o rinuncia",()=>{
  const p=player({viceOffers:VICES.slice(0,2)});
  const first=pickVice(p,"ripicca");
  assert.equal(viceCounter(first),28);
  assert.equal(viceAttack(first,20),19);
  assert.equal(viceAttack(first,1),1);
  assert.equal(pickVice(first,"resti"),first);
  assert.equal(pickVice(p,"rosso"),p);
  const next=drawVices(first);
  assert.equal(new Set(next.map(v=>v.id)).size,2);
  assert(!next.some(v=>v.id==="ripicca"));
  assert.equal(pickVice({...first,viceOffers:next},null).vices.length,1);
  assert.equal(pickVice({...first,viceOffers:next},next[1].id).vices.length,2);
  assert.equal(viceCounter(pickVice(p,null)),14);
});
test("La diretta rimborsata registra separatamente spesa e recupero",()=>{
  const p=player({money:8,fortune:1,petals:3});
  const spent=recordBalance(p,creditLiveMinigame(p,0));
  const settled=recordBalance(spent,creditExtras(spent,ticketExtras(p,{paid:12},0)));
  assert.equal(settled.money,12);
  assert.equal(settled.runLedger.moneySpent,8);
  assert.equal(settled.runLedger.moneyEarned,12);
});

test("Esperimenti al buio in entrambi i versi, nessun consumo a vuoto, una sola scoperta",()=>{
  for (const recipe of recipes) {
    assert.equal(findPair(recipe.parts),recipe);
    assert.equal(findPair([...recipe.parts].reverse()),recipe);
  }
  assert.equal(findPair(["erba","erba"]),null);
  const p=player({items:["erba","cerotto","sigaretta","erba","sigaretta"]});
  assert.equal(preparePair(p,findPair(["erba","cerotto"])?.id),p);
  const q=preparePair(p,"sigarettaErba");
  assert.deepEqual(q.knownRecipes,["sigarettaErba"]);
  assert.deepEqual(preparePair(q,"sigarettaErba").knownRecipes,q.knownRecipes);
});

test("Anche partendo con l’eredità restano due scelte distinte per ciascuno dei tre boss intermedi",()=>{
  for(const inherited of VICES){
    let p={vices:[inherited]};
    for(let i=0;i<3;i++){
      const viceOffers=drawVices(p);
      assert.equal(new Set(viceOffers.map(v=>v.id)).size,2);
      assert(!viceOffers.some(v=>p.vices.includes(v)));
      p=pickVice({...p,viceOffers},viceOffers[0].id);
    }
    assert.equal(p.vices.length,4);
    assert.equal(drawVices({}).length,2);
  }
});
