import test from "node:test";
import assert from "node:assert/strict";
import {playArcade,printArcade,cashValue} from "../src/utils/arcadeGames.js";
import {bancoPayout} from "../src/utils/banco13.js";
import {goldHelp,goldReadout,redeemGold,goldFactor} from "../src/utils/gold.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {localPrize,winSequence} from "../src/utils/ticketBeats.js";
const run=(s,...moves)=>moves.reduce(playArcade,s);
test("Tris da 50, Maneki, seconda tessera e accredito unico",()=>{
  const player={goldStamps:3,goldRedeemed:1};
  const local=localPrize(50,{maneki:true});
  const result=ticketSettlement(local.prize,"ruota",{player,paid:15});
  assert.equal(result.total,220);
  assert.deepEqual(winSequence(local,result).map(b=>[b.label,b.to]),[["Maneki Neko",55],["Oro",220]]);
  assert.equal(redeemGold(player,0),player);
  assert.match(goldHelp(goldReadout(player)),/seconda ×4/);
  const next=redeemGold(player,result.total);
  assert.equal(next.goldStamps,0);
  assert.equal(goldFactor({...next,goldStamps:3}),8);
  assert.equal(ticketSettlement(50,"ruota",{player,returnScreen:"introScratch"}).total,50);
});
test("Lavoro · una scelta per colonna, ritiro, scarti, soglia e sovraccarico",()=>{
  const f={fuses:[1,3,5,1,3,5,1,3,5],picks:[],total:0,target:11,pay:80};
  assert.equal(playArcade(f,3),f);
  const a=run(f,1,5);
  assert.equal(cashValue(a),18);
  assert.equal(run(a,"take",7).amount,18);
  assert.equal(run(a,7).amount,80);
  assert.equal(run(a,6).amount,14);
  assert.equal(run({...a,target:10},6).amount,25);
  assert.equal(run(a,8).amount,0);
  assert.equal(run({...a,floor:20},8).amount,20);
});
test("Cassaforte · le cifre adiacenti sono diverse e non si salta una scelta",()=>{
  for(let i=0;i<100;i++){
    const s=printArcade({id:"mahjong",prize:65});
    assert.ok(s.digits[0]>0 && s.digits[0]<9);
    assert.ok(s.digits.every((n,i)=>n>=0&&n<=9&&n!==s.digits[i-1]));
    assert.equal(run(s,"up",1,"take"),s);
    const first=run(s,0);
    assert.equal(run(first,0,1,"take"),first);
  }
});
test("Cassaforte · premio al secondo scatto, rischio, protezione e blocco",()=>{
  const s={...printArcade({id:"mahjong",prize:135}),digits:[7,3,9]};
  const a=run(s,0,"up","down",1);
  assert.equal(cashValue(a),30);
  assert.equal(run(a,"take","up",2).amount,30);
  assert.equal(run(a,"up",2,"take").amount,135);
  assert.equal(run(a,"down",2,"take").amount,0);
  assert.equal(run(s,0,"up",1,2).amount,0);
  assert.equal(run({...s,floor:25},0,"up",1).amount,25);
  for(const [i,direction] of [[0,"up"],[9,"down"]]){
    const first=i?"up":"down";
    assert.equal(run({...s,digits:[3,i,4]},0,first,1,direction,2).amount,135);
  }
});
test("Ruota · tris, ritiro, riserva, stop definitivo",()=>{
  const start=(...symbols)=>run({...printArcade({id:"ruota",cells:symbols.map(symbol=>({symbol})),prize:50}),spare:1},2,1,0);
  const pair=start(1,1,2);
  assert.equal(run(pair,"take").amount,20);
  assert.equal(run(pair,0,1).amount,0);
  assert.equal(run(pair,1).amount,60);
  assert.equal(run(start(1,2,3),1).amount,12);
  assert.equal(start(2,2,2).amount,50);
});
test("Banco 13 · due colori, metà al sicuro, numero pieno",()=>{
  for(const [i,draw] of [4,5,3,13].entries()){
    const ticket={numbers:[4,5,3,13],credit:30,draw};
    assert.equal(bancoPayout(ticket,"rosso",30),i%2?0:60);
    assert.equal(bancoPayout(ticket,"nero",15),i%2?45:15);
    assert.equal(bancoPayout(ticket,draw,30),120);
    assert.throws(()=>bancoPayout(ticket,99,15));
  }
});
test("Smalto · tre grattate, usura conservata, nessun impianto verniciabile",async t=>{
  const {createServer}=await import("vite");
  const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
  t.after(()=>vite.close());
  const {scratchNail}=await vite.ssrLoadModule("/src/utils/nail.js");
  const {NAIL_ITEMS:{smalto}}=await vite.ssrLoadModule("/src/hooks/useItemHandlers.js");
  const bare={state:"graffiata",scratchCount:2};
  for(const implant of ["ferro","oro","plastica"])assert.equal(smalto.canUse({...bare,implant}),false);
  let nail=smalto.apply(bare);
  for(const left of [3,2,1,0]){
    assert.deepEqual(nail,{...bare,smalto:left});
    nail=scratchNail(nail,4);
  }
  assert.equal(nail.scratchCount,3);
});
test("Banco di prova · anteprime della serie e nessun dato nascosto in stampa",async t=>{
  const {createServer}=await import("vite");
  const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},esbuild:{jsx:"automatic"},optimizeDeps:{noDiscovery:true}});
  t.after(()=>vite.close());
  const {TicketThumb}=await vite.ssrLoadModule("/src/components/TicketThumb.jsx");
  const {CARD_TYPES}=await import("../src/data/cards.js");
  const {createElement}=await import("react");
  const {renderToStaticMarkup}=await import("react-dom/server");
  const print=card=>renderToStaticMarkup(createElement(TicketThumb,{card}));
  const special={mahjong:3,ruota:3,tredici:1,setteEMezzo:5,doppioOnulla:0};
  for(const card of CARD_TYPES){
    const html=print(card);
    assert.ok(html.includes("thumb-"+card.id),card.id);
    assert.equal((html.match(/class="ticket97-silver"/g)||[]).length,special[card.id]??card.rows*card.cols,card.id);
    assert.equal(print({...card,prize:999,arcade:{digits:[1,8,2]},cells:[{symbol:"A"}]}),html);
  }
});
test("Ruota · un solo premio su tre, anche se si fermano i rulli al contrario",()=>{
  for(const reels of [[1,1,2],[1,2,3]])for(const spare of [0,1,2]){
    const s=run({...printArcade({id:"ruota",cells:reels.map(symbol=>({symbol})),prize:0}),spare},2,1,0);
    const outcomes=[0,1,2].map(i=>playArcade(s,i));
    assert.deepEqual(outcomes.map(t=>t.amount),[0,1,2].map(i=>i===spare?(s.pair?60:12):0));
    for(const t of outcomes){
      assert.equal(cashValue(t),0);
      assert.equal(playArcade(t,spare),t);
    }
  }
});
