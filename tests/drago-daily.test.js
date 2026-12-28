import test from 'node:test';
import assert from 'node:assert/strict';
import {getDay,dayKey,draw,play} from '../drago/daily.js';
test('Drago • giorno italiano e sfide condivise anche dopo mezzanotte',()=>{
  assert.equal(dayKey(new Date('2026-07-01T22:30:00Z')),'2026-07-02');
  assert.equal(dayKey(new Date('2026-12-01T23:10:00Z')),'2026-12-02');
  for(const s of ['2026-02-29','2026-06-31','2027-01-01',null,'x'])assert.equal(getDay(s,'2026-12-01'),'2026-12-01');
  assert.equal(getDay('2026-02-28','2026-03-01'),'2026-02-28');
  assert.deepEqual(draw('2026-03-01'),draw('2026-03-01'));
  assert.notDeepEqual(draw('2026-03-01'),draw('2026-03-02'));
});
test('Drago • 5 scelte, fuoco, incenso, rubino, uscita e caricamento difensivo',()=>{
 const board=draw('2026-03-01');
 const indices=kind=>board.flatMap((t,i)=>t.kind===kind?[i]:[]);
 const [a,b,c,d]=indices('gold'), [x,y]=indices('fire'), [r]=indices('ruby'), [z]=indices('incense');
 assert.equal(play(board,[x,y,a]).loot,0);
 assert.equal(play(board,[x,z,y,a,r]).loot,14);
 assert.equal(play(board,[x,a,'stop',y]).loot,7);
 assert.equal(play(board,['stop',a,b,c,d,r,x]).loot,56);
 assert.deepEqual(play(board,[a,a,-4,'1',22]).picks,[a]);
 assert.deepEqual(play(board,null).picks,[]);
});

import {encodeRound,decodeRound,inviteUrl} from '../drago/daily.js';
test('Drago • il confronto usa la partita conclusa, inclusi ritiro, sconfitta e pareggio a zero',()=>{
  const board=draw('2026-03-01');
  const indices=kind=>board.flatMap((t,i)=>t.kind===kind?[i]:[]);
  const [a,b,c,d]=indices('gold'), [x,y]=indices('fire'), [r]=indices('ruby'), [z,w,u]=indices('incense');
  for(const actions of [[a,'stop'],[a,x,y],[a,b,c,d,r],[x,z,w,u,r],[11,10,9,8,7]]){
    const href=inviteUrl('https://example.org/grattini-v3/drago/?foo=1#sfida=old','2026-03-01',board,actions);
    const url=new URL(href);
    assert.equal(url.search,'?giorno=2026-03-01');
    assert.equal(url.pathname,'/grattini-v3/drago/');
    const code=new URLSearchParams(url.hash.slice(1)).get('sfida');
    assert.deepEqual(decodeRound(board,code),play(board,actions));
  }
  assert.equal(encodeRound(board,[a]),'');
  const valid=encodeRound(board,[x,y]);
  for(const bad of [null,undefined,'','s','00s','ab0c','1000','9','3.5','-1','012345',valid+'s',valid+'0',z+'s']){
    assert.equal(decodeRound(board,bad),null);
  }
});
