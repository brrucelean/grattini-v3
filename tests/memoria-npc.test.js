import test from "node:test";
import assert from "node:assert/strict";
import {useEventHandlers} from "../src/hooks/useEventHandlers.js";
import {cashFavor, favorOffer, favorHint} from "../src/utils/npcFavors.js";

const start=()=>({
  money:100,activeNail:0,nails:Array.from({length:5},()=>({state:"sana",scratchCount:0})),
  items:[],grattatori:[],relics:[],scratchCards:[],
});
function choose(player,type,action,options={}) {
  const ctx={
    player,currentNode:{type},setScreen:s=>ctx.screen=s,updatePlayer:f=>ctx.player=f(ctx.player),
    showItemFound:()=>{},setItemFoundModal:()=>{},addLog:()=>{},...options,
  };
  useEventHandlers(ctx).handleEventChoice(action);
  return ctx;
}
const spend=(player,type)=>choose(player,type,"favor_"+type).player;

test("Mendicante → Guantaia. Si duplica il primo acquisto anche se lo si è già consumato",()=>{
  const bought=choose(start(),"mendicante","stall_ditale").player;
  assert.equal(bought.npcFavors.scontrino,"ditale");
  const second=choose({...bought,npcVisits:{mendicante:2}},"mendicante","stall_guantoBoss").player;
  const spent={...second,grattatori:[]};
  const got=spend(spent,"guantaio");
  assert.equal(got.grattatori[0].id,"ditale");
  assert.equal(got.grattatori[0].usesLeft,2);
  assert.equal(got.money,spent.money);
  assert.equal(spend(got,"ladro"),got);
  assert.equal(spend(got,"guantaio"),got);
  assert.equal(choose(got,"mendicante","stall_ditale").player.npcFavors.scontrino,false);
});
test("Mendicante → Ladro. Nessun furto, niente copia. Il Plettro non spreca lo scontrino",()=>{
  const bought=choose(start(),"mendicante","stall_ditale").player;
  assert.equal(favorOffer({...bought,equippedGrattatore:{silent:true}},{type:"ladro"}),null);
  const left=choose(bought,"ladro","favor_ladro");
  assert.equal(left.screen,"map");
  assert.equal(left.player.grattatori,bought.grattatori);
  assert.equal(left.player.money,bought.money);
  assert.equal(spend(left.player,"guantaio"),left.player);
});

test("Sacerdote → Anziana. Il cero evita lo strappo e conserva lo smalto o ricrea una sola unghia",()=>{
  const blessed=choose(start(),"sacerdote","dona5").player;
  const safe=spend(blessed,"anziana");
  assert.deepEqual(safe.nails.map(n=>n.smalto),[4,1,1,1,1]);
  assert.equal(safe.anzianaVisits,1);
  assert.equal(spend(safe,"stregone"),safe);
  const damaged={...blessed,nails:blessed.nails.map((n,i)=>i<2?{...n,state:"morta",implant:"oro",implantUses:1}:n)};
  const restored=spend(damaged,"anziana");
  assert.equal(restored.nails[0].state,"sana");
  assert.equal(restored.nails[0].implant,null);
  assert.equal(restored.nails[0].smalto,0);
  assert.equal(restored.nails[1].state,"morta");
});
test("Sacerdote → Stregone. La Fortuna del cero e la benedizione hanno scadenze separate",()=>{
  const p=choose(start(),"sacerdote","dona5").player;
  const q=spend(p,"stregone");
  assert.deepEqual(q.fortuneEffects.map(e=>[e.amount,e.turns]),[[1,3],[2,5]]);
  assert.equal(spend(q,"anziana"),q);
  assert.equal(choose(q,"sacerdote","dona5").player.npcFavors.cero,false);
});

test("Poliziotto → Streamer. Il primo verbale rende la multa + €10. Non si può consegnare due volte",()=>{
  for(const fine of [20,40]){
    const p=choose({...start(),giornalettoRead:fine===40},"poliziotto","pagaMulta").player;
    assert.equal(p.money,100-fine);
    const q=spend(p,"streamer");
    assert.equal(q.money,110);
    assert.equal(spend(q,"streamer"),q);
    assert.equal(spend(q,"spacciatore"),q);
    assert.equal(choose(q,"poliziotto","pagaMulta").player.npcFavors.verbale,false);
  }
});
test("Poliziotto → Spacciatore. Il verbale concede una tregua anche alla spia, senza cancellarne la fama",()=>{
  const p=choose({...start(),snitchedOn:true},"poliziotto","pagaMulta").player;
  const r=choose(p,"spacciatore","favor_spacciatore",{currentNode:{type:"spacciatore",angry:true}});
  assert.equal(r.screen,"map");
  assert.equal(r.player.snitchedOn,true);
  assert.equal(r.player.grattatori[0].id,"plettro");
  assert.equal(spend(r.player,"streamer"),r.player);
});

test("Importi insufficienti, multa bloccata e tappa segreta non generano né consumano favori",()=>{
  const p={...start(),money:0};
  assert.equal(choose(p,"poliziotto","pagaMulta").player,p);
  assert.equal(choose(p,"mendicante","stall_ditale").player,p);
  assert.equal(choose(p,"sacerdote","dona5").player,p);
  const q=start();
  assert.equal(choose(q,"poliziotto","pagaMulta",{tokenBlocksNegative:()=>true}).player,q);
  assert.ok(favorHint(q,"verbale"));
  const old=choose(q,"poliziotto","pagaMulta").player;
  assert.equal(cashFavor(old,{type:"streamer",secret:true},"favor_streamer"),old);
  assert.equal(cashFavor(old,{type:"streamer"},"favor_spacciatore"),old);
  assert.equal(choose(old,"streamer","streamerSkip").player,old);
});
