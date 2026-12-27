import test from "node:test";
import assert from "node:assert/strict";
import {ticketPair} from "../src/utils/ticketSynergies.js";
import {ticketExtras,creditExtras} from "../src/utils/ticketExtras.js";
import {cashFavor} from "../src/utils/npcFavors.js";
import {favorRoutes} from "../src/utils/favorRoutes.js";
import {makeGrattatore} from "../src/data/items.js";
import {createTokenState} from "../src/utils/tokens.js";
import {bite,checkNote,toothMark,uvLeft,uvTwin} from "../src/utils/nightGames.js";
import {generateCard,matchWinSymbol,setteEMezzoPrize} from "../src/utils/card.js";
import {CARD_BALANCE} from "../src/data/cards.js";
import {historicBalance} from "../scripts/stampa-storica.mjs";

const player=(id,equipped="ottone")=>({
  grattatori:[],equippedGrattatore:makeGrattatore(id),tokens:{...createTokenState(),equipped},nails:[{state:"sana"}]
});

test("Due combinazioni di Ottone, solo se la pedina è attiva e il biglietto è pagato",()=>{
 for(const [id,tool,expected] of [["boccaDrago","bullone","tempra"],["fintoMilionario","chiaveOttone","carbone"]]){
   const p=player(tool),card={id,paid:5};
   assert.equal(ticketPair(p,card).id,expected);
   assert.equal(ticketPair(p,{...card,paid:0}),null);
   assert.equal(ticketPair(p,{...card,bluffCard:true}),null);
   assert.equal(ticketPair(p,card,{intro:true}),null);
   p.tokens.counters.tilt=1;
   assert.equal(ticketPair(p,card),null);
 }
});

test("La fiammella è locale a un dente. Tempra la raffredda solo a un fuoco",()=>{
 const t={kind:"fire",smoke:true};
 assert.equal(toothMark(t,0,"tempra"),"fire");
 assert.equal(toothMark(t,1,"tempra"),"ice");
 assert.equal(toothMark(t,1,null),"fire");
 assert.equal(toothMark({...t,scratched:true},1,"tempra"),null);
 assert.equal(toothMark({kind:"fire"},1,"tempra"),null);
 assert.equal(bite({gold:6,heat:1},{kind:"incense"}).heat,0);
});

test("Carta carbone verifica due titoli con il primo UV e ne lascia esattamente due",()=>{
 let t=Array.from({length:9},()=>({scratched:true}));
 assert.equal(uvTwin(t,0,"carbone"),8);
 assert.equal(uvTwin(t,0,null),-1);
 assert.equal(uvTwin(t,4,"carbone"),-1);
 t[8].scratched=false;
 assert.equal(uvTwin(t,0,"carbone"),-1);
 t[8]={isItem:true,scratched:true};
 assert.equal(uvTwin(t,0,"carbone"),-1);
 t[8]={scratched:true};
 t=checkNote(t,8,"carbone");
 assert.equal(t[0].echo,true);
 assert.equal(uvLeft(t),2);
 assert.equal(checkNote(t,0,"carbone"),t);
 t=checkNote(checkNote(t,3,"carbone"),2,"carbone");
 assert.equal(uvLeft(t),0);
 assert.equal(t.filter(n=>n.checked).length,4);
 assert.equal(checkNote(t,1,"carbone"),t);
});

test("La Mezza lira si riceve una volta e si sceglie una sola ricompensa",()=>{
 const p=player("moneta_argento","ficheBlu"),c={id:"puzzle",paid:5};
 for(const no of [ticketExtras(p,c,1),ticketExtras(p,c,0,{abandoned:true}),ticketExtras(p,{...c,paid:4},0)])assert.ok(!no.lira);
 const q=creditExtras(p,ticketExtras(p,c,0));
 assert.ok(q.npcFavors.lira);
 for(const [type,tools] of [["mendicante",["bullone","chiaveOttone"]],["bambino",["moneta_oro"]]]){
   const gift=cashFavor(q,{type},"favor_"+type);
   assert.deepEqual(gift.grattatori.map(g=>g.id),tools);
   assert.equal(cashFavor(gift,{type},"favor_"+type),gift);
   assert.ok(!ticketExtras(gift,c,0).lira);
 }
});

test("La pista più breve parte da una scelta valida e non attraversa i segreti chiusi",()=>{
 const p={...player("bullone"),npcFavors:{lira:true}};
 const map={rows:[[{id:"a"},{id:"b",secret:true}],[{id:"c",type:"mendicante"},{id:"d",type:"bambino"}],[{id:"e",type:"bambino"}]],connections:{a:["d"],b:["c"],d:["e"]}};
 assert.deepEqual(favorRoutes(p,map,["a","b"],n=>n.secret).map(r=>r.path),[["a","d"]]);
 assert.equal(favorRoutes(p,map,["a","b"],()=>false).length,2);
 assert.equal(favorRoutes({...p,npcFavors:{lira:false}},map,["a"],()=>false).length,0);
});

test("Di misura paga due euro solo contro 6 o 6½. Il sette e mezzo esatto resta a sei",()=>{
 assert.equal(setteEMezzoPrize(6,5.5),1);
 assert.equal(setteEMezzoPrize(6.5,6),2);
 assert.equal(setteEMezzoPrize(7,6),1);
 assert.equal(setteEMezzoPrize(7,6.5),2);
 assert.equal(setteEMezzoPrize(7.5,7),6);
});

test("Le nuove fasce stampano combinazioni reali, sopra listino e senza sottrarre probabilità ai premi alti",()=>{
 const saved=Math.random;
 try {
  for(const [id,b] of Object.entries(CARD_BALANCE)){
    if(!b.extraBand)continue;
    assert.ok(Math.abs((b.winChance-b.extraBand.chance)-historicBalance[id].winChance)<1e-8);
    Math.random=()=>{Math.random=saved;return b.winChance-.01};
    const c=generateCard(id);
    assert.ok(c.prize>c.cost);
    assert.equal(c.prize,b.extraBand.prize);
    assert.ok(matchWinSymbol(c.cells.map(cell=>({...cell,scratched:true})),c.matchNeeded));
    assert.ok(generateCard(id,0,0,true).prize>=b.prizeMin);
  }
 }finally{Math.random=saved}
});
