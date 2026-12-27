import test from "node:test";
import assert from "node:assert/strict";
import {receiptTier,printKind,carmeloReceipt} from "../src/utils/register.js";
import {localPrize,winSequence} from "../src/utils/ticketBeats.js";
import {ticketSettlement,payingCells} from "../src/utils/ticketPlay.js";

test("Un recupero, un rimborso e un annullamento non celebrano una vincita",()=>{
  assert.deepEqual(receiptTier(1,2),{level:0,title:"Recupero"});
  assert.deepEqual(receiptTier(2,2),{level:0,title:"Rimborso"});
  assert.equal(receiptTier(10000,1,true).level,0);
  assert.deepEqual([2,5,20,1000,10000].map(n=>receiptTier(n,1).level),[1,2,3,4,5]);
  assert.equal(receiptTier(20,15).level,1);
});

test("Il Miliardario accende solo i premi in ordine di scoperta, anche dopo due STOP",()=>{
  const cells=[{value:35},{isStop:true},{value:20},{isStop:true},{isItem:true}].map(c=>({...c,scratched:true}));
  cells.push({value:55,scratched:false});
  assert.deepEqual(payingCells(cells,{mechanic:"collect"},null,[2,3,1,0,4]),[2,0]);
});

test("Il conto espone quattro passaggi sul premio da 345 euro, fino a 9108",()=>{
  const local=localPrize(345);
  const settled=ticketSettlement(local.prize,"miliardario",{player:{
    grattaMania:true,grattaManiaTurns:1,counterSign:{},goldStamps:3,goldRedeemed:1,consecutiveWins:3
  },paid:22.5});
  const beats=winSequence(local,settled);
  assert.deepEqual(beats.map(printKind),["seal","seal","gold","serial"]);
  assert.deepEqual(beats.map(b=>b.to),[1035,2070,8280,9108]);
  assert.equal(settled.total,beats.at(-1).to);
});

test("Il tipo di suono distingue una decurtazione dal bonus della reliquia",()=>{
  assert.equal(printKind({label:"Maneki Neko",from:10,to:15}),"cat");
  assert.equal(printKind({label:"Limite del piede",from:700,to:500}),"loss");
});

test("Carmelo distingue il Bottone speso sul perdente dal 7 contro 4½ successivo",()=>{
  const past=[{cardName:"Puzzle",prize:11},{cardName:"Porta Sfortuna",prize:0,toolName:"Bottone"}];
  const card={name:"Sette e Mezzo",cost:1};
  const settled={card,settled:true,prize:1};
  const entries=carmeloReceipt(past,card,null,settled);
  assert.match(entries[1].text,/2\/3.*Nessun premio.*Bottone usato/);
  assert.equal(entries[2].text,"3/3 · Sette e Mezzo · Premio €1 · Unghia");
  assert.equal(receiptTier(1,0).title,"Hai vinto");
  assert.match(carmeloReceipt([], {...card},null,settled)[0].text,/Gratis/);
  const tool={name:"Bottone",effect:"bonusChance",value:.2};
  const {prize}=localPrize(1,{tool});
  assert.equal(prize,2);
  assert.match(carmeloReceipt([],card,tool,{...settled,prize})[0].text,/Premio €2 · Bottone/);
});
