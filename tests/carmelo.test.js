import test from "node:test";
import assert from "node:assert/strict";
import {counterQuote,leaveCounter} from "../src/utils/carmelo.js";
import {purchaseTicket} from "../src/utils/shop.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {ticketWear} from "../src/utils/wear.js";
import {duelDamage,duelArmor,scratchNail,degradeNailObj} from "../src/utils/nail.js";
import {nailImpact} from "../src/utils/duelNotice.js";
import {dealDuelHand,changeCard,canChangeCard,CHANGE_TO} from "../src/utils/combat.js";
import {getStatusChips} from "../src/components/shell/statusChips.js";

const start={money:0,scratchCards:[{},{}]};
const id="fortunaFlash";
test("Incasso anticipato unico, nessun omaggio residuo",()=>{
  const p=leaveCounter(start,12);
  assert.equal(p.money,12);
  assert.deepEqual(p.scratchCards,[]);
  assert.equal(leaveCounter(p,12),p);
});
test("Buono frazionato, prezzo realmente pagato, scorte e saldo mai negativi",()=>{
  const p=leaveCounter(start,0,true);
  assert.equal(p.money,0);
  assert.equal(p.carmeloCredit,5);
  assert.deepEqual(counterQuote(p,id,.45,1),{cash:.45,credit:0,light:false});
  const buy=(p,id,price)=>{
    const {cash,credit,light}=counterQuote(p,id,price,0);
    return purchaseTicket(p,{id,light},cash,credit);
  };
  const one=buy(p,id,.45),two=buy(one,id,.45);
  assert.equal(one.carmeloCredit,4.55);
  assert.equal(one.scratchCards[0].paid,0);
  assert.equal(buy(two,id,.45),two);
  assert.equal(buy(two,"fintoMilionario",4.5),two);
  const last=buy({...two,money:1},"fintoMilionario",4.5);
  assert.equal(last.money,.6);
  assert.equal(last.carmeloCredit,0);
  assert.equal(last.scratchCards[2].paid,.4);
  assert.equal(last.scratchCards[2].light,false);
  assert.equal(getStatusChips(p,0).filter(c=>c.key==="buono").length,1);
  assert.equal(getStatusChips(p,1).filter(c=>c.key==="buono").length,0);
});
test("Al Nord le prime vincite pagano solo il premio e i moltiplicatori effettivi",()=>{
  for (const player of [leaveCounter(start,0,true),leaveCounter(start,12)]) {
    for(const id of ["fortunaFlash","setteEMezzo","portaFortuna"]){
      const ctx={player,card:{id,light:true},currentBiome:0,opened:1};
      assert.equal(ticketSettlement(2,id,ctx).total,2);
      assert.equal(ticketSettlement(2,id,{...ctx,player:{...player,goldStamps:3}}).total,4);
      assert.equal(ticketSettlement(0,id,ctx).total,0);
    }
  }
  assert.equal(ticketWear(1,false,true),5);
  assert.equal(ticketWear(1,true,true),4);
  assert.equal(ticketWear(1),4);
});
test("Impianti finiti in duello, usi separati sui biglietti, anche sull’ultimo dito",()=>{
  for(const [implant,cap] of [["plastica",1],["ferro",2],["oro",3]]){
    const n={state:"sana",implant,implantUses:cap+2,scratchCount:0};
    assert.equal(duelArmor(degradeNailObj(n)),cap);
    const worn=scratchNail({...n,scratchCount:2},3,duelDamage);
    assert.equal(duelArmor(worn),cap-1);
    const dead={state:"morta"};
    for (const row of [[dead,n],[n,dead]]){
      const {nails,hits}=nailImpact(row,cap+1,duelDamage);
      assert.equal(hits,1);
      const target=nails[row.indexOf(n)];
      assert.equal(target.implant,null);
      assert.equal(target.state,"graffiata");
      assert.equal(target.implantUses,0);
    }
    assert.equal(n.implantUses,cap+2);
  }
});
test("Cambio a Napoli solo con eccedenza, mantiene rarità e posti già usati",()=>{
  const e={name:"Il Napoletano",isBoss:true};
  assert.ok(canChangeCard(e,{money:620}));
  assert.ok(!canChangeCard(e,{money:619.99}));
  assert.ok(!canChangeCard(e,{money:700,changedInNaples:true}));
  assert.ok(!canChangeCard({...e,name:"Il Broker"},{money:700}));
  const hand=dealDuelHand([],[],true);
  assert.equal(changeCard(hand,[0],0),hand);
  const changed=changeCard(hand,[0],1);
  assert.equal(changed[1].category,CHANGE_TO[hand[1].category]);
  assert.equal(changed[1].edition,hand[1].edition);
  assert.equal(changed[1].scratched,false);
  assert.equal(changed.filter((v,i)=>v!==hand[i]).length,1);
  let live=changed;
  for(let i=0;i<3;i++){
    live=dealDuelHand(live,[3*i,3*i+1,3*i+2],true);
    assert.equal(live.filter(Boolean).length,[6,3,9][i]);
  }
});
