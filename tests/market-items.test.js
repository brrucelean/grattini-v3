import test from "node:test";
import assert from "node:assert/strict";
import {CARD_TYPES} from "../src/data/cards.js";
import {canStamp,stampTicket} from "../src/utils/winningStamp.js";
import {generateCard,matchWinSymbol} from "../src/utils/card.js";
import {stallFor} from "../src/utils/npcEncounters.js";
import {shopStock} from "../src/components/shop/stock.js";
import {applyKawaii,degradeNailObj} from "../src/utils/nail.js";
import {wearLimit} from "../src/utils/wear.js";
import {useEventHandlers} from "../src/hooks/useEventHandlers.js";

const compatible=["fortunaFlash","portaFortuna","puzzle","maledetto","turistaPerSempre"];
test("Timbro · 17 tipi, solo combinazioni reali, nessuna perdita di premio o oggetti",()=>{
  for(const type of CARD_TYPES)for(let i=0;i<60;i++){
    const c={...generateCard(type.id),owned:true,paid:3.75};
    const out=stampTicket(c);
    if(!compatible.includes(c.id)){assert.equal(out,c);continue;}
    assert.ok(out.stamped && out.prize>0 && out.prize>=c.prize);
    assert.equal(out.paid,3.75);
    assert.ok(matchWinSymbol(out.cells.map(x=>({...x,scratched:true})),out.matchNeeded));
    assert.deepEqual(out.cells.filter(x=>x.isItem||x.isJolly),c.cells.filter(x=>x.isItem||x.isJolly));
    assert.equal(stampTicket(out),out);
    for(const flags of [{owned:false},{bluffCard:true},{isContrabbando:true},{scratchCount:1}]){
      assert.equal(canStamp({...c,...flags}),false);
    }
  }
});
test("Alluce Kawaii · conserva premio, protezioni e resistenza anche da ferito",()=>{
  const toe=applyKawaii({hand:"piede",state:"piede",smalto:2,cremaHP:3});
  assert.equal(toe.state,"piede");assert.equal(toe.kawaiiToe,true);
  assert.equal(degradeNailObj(toe,5).kawaiiToe,true);
  const hurt=degradeNailObj(toe,6);
  assert.equal(hurt.state,"graffiata");assert.equal(wearLimit(hurt,4),12);
  assert.equal(applyKawaii(hurt).state,"kawaii");
});
const start=()=>({money:100,hasVIP:true,scratchCards:[],items:[],nails:[{state:"sana"},{state:"sana"}],grattatori:[],activeNail:0});
function buy(player,action,type="mendicante"){
  const ctx={player,currentNode:{type},setScreen:()=>{},setItemFoundModal:()=>{},addLog:()=>{},updatePlayer:f=>ctx.player=f(ctx.player)};
  useEventHandlers(ctx).handleEventChoice(action);
  return ctx.player;
}
test("Mercato · assortimento separato dal tabaccaio, conti e scorte verificati",()=>{
  const ids=new Set();
  for(let n=1;n<=4;n++){
    const p={...start(),npcVisits:{mendicante:n}};
    for(const {id,price} of stallFor(p).offers){
      ids.add(id);
      const next=buy(p,"stall_"+id);
      assert.equal(next.money,100-price);
      assert(next.items.includes(id)||next.grattatori.some(g=>g.id===id));
      assert.equal(buy(p,"stall_"+id,"guantaio"),p);
    }
  }
  for(let i=0;i<48;i++){
    const s=shopStock(start(),i%4,2,i);
    for(const piece of [...s.grattatori,...s.consumabili,...s.vipItems])assert(!ids.has(piece.id));
  }
  for(const p of [{...start(),money:1},{...start(),items:Array(8).fill("cerotto")}]){
    assert.equal(buy(p,"stall_timbroVincente"),p);
    assert.equal(buy(p,"stall_clipVirale"),p);
  }
  const p=start(),q=buy(p,"barattoBiglietti");
  assert.equal(q.scratchCards.length,2);
  assert(q.scratchCards.every(c=>c.owned&&c.paid===0));
  assert.equal(q.nails[0].state,"morta");assert.equal(buy(q,"barattoBiglietti"),q);
});
