import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCombatHand} from '../src/utils/combat.js';
import {previewTactic} from '../src/utils/duelTactics.js';
import {seriesOffer,resetSeries} from '../src/utils/cut.js';
import {ticketExtras,creditExtras} from '../src/utils/ticketExtras.js';
import {purchaseTicket} from '../src/utils/shop.js';
import {generateCard} from '../src/utils/card.js';

test("Il finale di ogni famiglia riposa anche se due copie della tecnica erano sul tavolo",()=>{
  const families=['COMBATTIMENTO','DIFESA','DENARO'];
  let played=[];
  for(let i=0;i<1000;i++){
    const hand=generateCombatHand(9,played);
    assert.equal(hand.length,9);
    const marks=hand.map(c=>c.mark);
    assert.equal(new Set(marks).size,6);
    for(const c of hand){
      assert.ok(marks.filter(m=>m===c.mark).length<=2);
      assert.ok(previewTactic(c).name);
    }
    for(const suit of families){
      const last=played.filter(c=>c.category===suit).at(-1);
      const group=hand.filter(c=>c.category===suit);
      assert.ok(group.length>=2);
      if(last)assert.ok(!marks.includes(last.mark));
    }
    played=hand.slice(0,3);
  }
});
test("Carica, Affondo e Rilancio cambiano la mano successiva. Agguato somma Carica solo se è immediata",()=>{
  const first=generateCombatHand(9);
  const sequence=['carica','affondo','rilancio'].map(m=>first.find(c=>c.mark===m));
  const next=generateCombatHand(9,sequence);
  assert.ok(next.some(c=>c.mark==='affondo'));
  assert.ok(next.some(c=>c.mark==='specchio'));
  assert.ok(!next.some(c=>['carica','rilancio'].includes(c.mark)));
  const agguato=next.find(c=>c.mark==='agguato');
  const move={category:'COMBATTIMENTO'};
  assert.equal(previewTactic(agguato,{move}).bonus,10);
  assert.equal(previewTactic(agguato,{move,previous:sequence[0]}).bonus,22);
  assert.equal(previewTactic(agguato,{}).bonus,0);
});
test("Specchio risponde solo allo scudo. Scippo ferma la cura e funziona anche in furia",()=>{
  const move={category:'DIFESA'};
  assert.equal(previewTactic({mark:'specchio'},{move}).direct,12);
  for(const fury of [0,2]){
    const steal=previewTactic({mark:'scippo'},{move:{category:'DENARO'},fury});
    assert.equal(steal.direct,10);assert.ok(steal.cancel);
  }
  assert.ok(!previewTactic({mark:'scippo'},{move}).active);
  assert.ok(!previewTactic({mark:'specchio'},{}).active);
});
test("Partita ricca, tre serie diverse acquistate. Il duplicato, il falso e la rinuncia non danno vantaggi",()=>{
  let p={money:10700,fortune:0,scratchCards:[]};
  const buy=(id,cost,prize)=>{
    const bought=purchaseTicket(p,generateCard(id),cost);
    const card=bought.scratchCards.at(-1);
    const extra=ticketExtras(bought,card,prize);
    p=creditExtras(bought,extra);
  };
  buy('puzzle',10,0);assert.ok(p.bossCut);
  buy('puzzle',10,22);assert.equal(p.bossTear,undefined);
  for(const card of [{isContrabbando:true},{bluffCard:true},{paid:4.99}]){
    assert.equal(seriesOffer(p,{id:'miliardario',paid:30,...card}),null);
  }
  assert.equal(seriesOffer(p,{id:'miliardario',paid:30},{abandoned:true}),null);
  buy('miliardario',30,100);assert.equal(p.bossTear,1);
  buy('boccaDrago',20,0);assert.equal(p.bossTear,2);
  assert.equal(p.money,10630);
  assert.equal(seriesOffer(p,{id:'ruota',paid:15}),null);
  const done=resetSeries(p);
  assert.equal(done.bossTear,0);assert.equal(done.bossCut,false);
  assert.equal(seriesOffer(done,{id:'puzzle',paid:10}).name,'Taglio');
});
