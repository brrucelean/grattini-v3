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
