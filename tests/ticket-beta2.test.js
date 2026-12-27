import test from "node:test";
import assert from "node:assert/strict";
import {CARD_TYPES, COLLECT_VALUES, STOP_COUNT} from "../src/data/cards.js";
import {createTokenState} from "../src/utils/tokens.js";
import {generateCard, matchWinSymbol} from "../src/utils/card.js";
import {boltGuard,collectReceipt} from "../src/utils/collectRisk.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {openChances,touristMiss,introResult,canWarnAboutRot,winSequence,localPrize} from "../src/utils/ticketBeats.js";
import {dragonTeeth} from "../src/utils/nightGames.js";

test("Miliardario · la stampa espone il massimo teorico e non il totale nascosto",t=>{
  const list=CARD_TYPES.find(c=>c.id==="miliardario");
  assert.equal(list.maxPrize,1210);
  assert.deepEqual(COLLECT_VALUES,[8,15,20,35,55,110]);
  const rng=t.mock.method(Math,"random",()=>.9999);
  const rich=generateCard(list.id);
  rng.mock.mockImplementation(()=>0);
  const cheap=generateCard(list.id);
  assert.equal(rich.maxPrize,cheap.maxPrize);
  assert.equal(cheap.prize,88);
  assert.equal(rich.prize,list.maxPrize);
  assert.equal(rich.cells.filter(c=>c.isStop).length,STOP_COUNT);
});

test("Miliardario · due STOP bloccati, sei importi, incasso anticipato di 9.108 euro",()=>{
  const values=[35,20,15,110,55,110];
  const cells=values.map(value=>({value,scratched:true})).concat(Array.from({length:2},()=>({isStop:true,scratched:true})));
  const guard=boltGuard(cells,{effect:"ignoreMalus"},{...createTokenState(),equipped:"magnetica"});
  assert.equal(guard.stops,3);
  assert.match(collectReceipt(16-cells.length,guard.stops),/anticipato/);
  assert.match(collectReceipt(3,guard.stops),/Tutte/);
  const local=localPrize(values.reduce((a,b)=>a+b,0));
  const result=ticketSettlement(local.prize,"miliardario",{player:{
    grattaMania:true,grattaManiaTurns:1,counterSign:{},goldStamps:3,goldRedeemed:1,consecutiveWins:3
  },paid:22.5});
  assert.equal(result.total,9108);
  assert.deepEqual(winSequence(local,result).map(step=>step.to),[1035,2070,8280,9108]);
});

test("Carmelo · niente uscite premature né premi da zero al banco",()=>{
  const blank={prize:0};
  const winner={prize:70};
  assert.equal(introResult([{}],[blank,blank]).empty,false);
  assert.equal(introResult([],[blank,blank,blank]).empty,true);
  assert.deepEqual(introResult([],[blank,winner,blank]),{choosing:true,empty:false,winners:[winner],best:70});
});

test("Puzzle · il consiglio sulla marcia riguarda solo una grattata ancora possibile",()=>{
  const partial={locked:false,winFound:false,scratched:10,totalCells:12,rot:true,counts:{A:2}};
  assert.ok(canWarnAboutRot(partial));
  for(const stop of [{locked:true},{winFound:true},{scratched:12},{rot:false},{protectedByTool:true},{counts:{A:1}},{alreadyWarned:true}]){
    assert.equal(canWarnAboutRot({...partial,...stop}),false);
  }
});

test("Turista · sette coppie e jolly, un terzo simbolo corrispondente conclude il poker",()=>{
  const cells=Array.from("AABBCCDDEEFFGG").map(symbol=>({symbol,scratched:true}));
  cells.push({symbol:"✨",isJolly:true,scratched:true},{scratched:false,get symbol(){throw Error("Non leggere il simbolo coperto")}});
  const chance=openChances(cells,4);
  assert.equal(chance.hasJoker,true);
  assert.deepEqual(chance.targets,Array.from("ABCDEFG"));
  assert.equal(chance.last,15);
  for(const symbol of "ABCDEFGH"){
    const played=cells.slice(0,-1).concat({symbol,scratched:true});
    assert.equal(matchWinSymbol(played,4),symbol==="H"?null:symbol);
    if(symbol==="H")assert.match(touristMiss(played),/3 su 4/);
  }
});

test("Bocca del Drago · il dente fumante resta un fuoco anche con il Malocchio",()=>{
  for(const protectedByRelic of [true,false]){
    const teeth=dragonTeeth({cells:[],isWinner:false},protectedByRelic);
    assert.deepEqual(teeth.filter(t=>t.smoke).map(t=>t.kind),["fire"]);
    assert.equal(teeth.filter(t=>t.kind==="fire").length,protectedByRelic?2:4);
  }
});
