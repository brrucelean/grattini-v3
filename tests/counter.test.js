import test from 'node:test';
import assert from 'node:assert/strict';
import {availableCash,breakSeal,enterBoss,entrance,pawnRelic,recoverRelic,sealEnvelope} from '../src/utils/counter.js';
import {purchaseTicket} from '../src/utils/shop.js';
import {recordBalance} from '../src/utils/runLedger.js';
import {RELIC_DEFS} from '../src/data/items.js';
import {hasRelic,pickNewRelic} from '../src/utils/hasRelic.js';

const relic=id=>({id,...RELIC_DEFS[id]});
const player={money:200,relics:[relic('cornetto'),relic('manekiNeko')],scratchCards:[]};
test('Soglie e saldo esatto, nessun doppio sigillo',()=>{
  assert.deepEqual([0,1,2,3].map(entrance),[200,300,500,700]);
  assert.equal(sealEnvelope(player,1),player);
  const closed=sealEnvelope(player,0);
  assert.equal(sealEnvelope(closed,0),closed);
  assert.equal(availableCash(closed),0);
  assert.equal(availableCash(breakSeal(closed)),200);
  assert.equal(availableCash(enterBoss(closed)),200);
});
test('Nessuna spesa involontaria, neanche per un centesimo',()=>{
  const p=sealEnvelope({...player,money:200.45},0),card={id:'a'};
  assert.equal(purchaseTicket(p,card,.46),p);
  const q=purchaseTicket(p,card,.45);
  assert.equal(availableCash(q),0);
  assert.equal(q.money,200);
  assert.equal(q.scratchCards.length,1);
});
test('Una perdita rompe il sigillo. Nessuna riserva fantasma al successivo accredito',()=>{
  const p=sealEnvelope(player,0);
  const q=recordBalance(p,{...p,money:199.99});
  assert.equal(q.sealedFor,0);
  assert.equal(availableCash(recordBalance(q,{...q,money:220})),220);
});
test('Il pegno sospende la reliquia. Riscatto con sovrapprezzo solo sui soldi liberi',()=>{
  const p=sealEnvelope(player,0);
  const q=recordBalance(p,pawnRelic(p,0,'cornetto'));
  assert.equal(hasRelic(q,'minFortune1'),false);
  assert.equal(q.runLedger.borrowed,40);
  assert.equal(recoverRelic(q),q);
  const r=breakSeal(q),s=recordBalance(r,recoverRelic(r));
  assert.equal(s.money,195);
  assert.equal(s.runLedger.repaid,45);
  assert.equal(hasRelic(s,'minFortune1'),true);
  assert.equal(pawnRelic(s,0,'manekiNeko'),s);
  assert.equal(pawnRelic(s,1,'manekiNeko').money,255);
});
test('Niente oggetti normali, pegni simultanei o riscatti ripetuti',()=>{
  const p={...player,relics:[...player.relics,{id:'bottone'}]};
  assert.equal(pawnRelic(p,0,'bottone'),p);
  const q=pawnRelic(p,0,'manekiNeko');
  assert.equal(q.pledge.due,65);
  assert.equal(pawnRelic(q,1,'cornetto'),q);
  const r=recoverRelic(q);
  assert.equal(recoverRelic(r),r);
});
test('Una reliquia in vetrina resta esclusa dal sorteggio dopo il boss',()=>{
  const p={...player,relics:Object.keys(RELIC_DEFS).map(relic)};
  const q=pawnRelic(p,0,'cornetto');
  assert.equal(pickNewRelic(q),null);
  const r=enterBoss(q);
  assert.equal(pickNewRelic(r),null);
  assert.equal(r.forfeited.length,1);
  assert.equal(recoverRelic(r),r);
  assert.equal(enterBoss(r),r);
});
