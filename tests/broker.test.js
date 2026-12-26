import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_COMBAT_POOLS } from '../src/data/combat.js';
import { attackTerms, lineFor } from '../src/components/broker/ledger.js';

const terms = { fury:0, elite:false, shield:20 };
test('Broker • mosse stampate e furia', () => {
  const pool = ENEMY_COMBAT_POOLS["Il Broker"];
  const print = (category,t) => pool[category].map(c=>lineFor({...c,category},t));
  assert.deepEqual(print("COMBATTIMENTO",terms),["Furto fino a €20","Unghia −2","Furto fino a €30"]);
  assert.deepEqual(print("DENARO",terms),["Vita +9","Vita +19","Vita +28"]);
  assert.deepEqual(print("DIFESA",terms),["Scudo +20","Scudo +20"]);
  const fury={...terms, fury:1,theftMultiplier:.5};
  assert.deepEqual(print('COMBATTIMENTO',fury),['Furto fino a €15','Unghia −3','Furto fino a €20']);
  assert.deepEqual(print('DENARO',fury),Array(3).fill('Cura sospesa'));
  assert.equal(lineFor(pool.COMBATTIMENTO[1],{...terms,immune:true}),'Colpo protetto');
});
test('Danno e furto degli altri avversari restano invariati',()=>{
  assert.equal(attackTerms({effect:'lightDamage'},1,true).baseSteps,3);
  assert.equal(attackTerms({effect:'killNail'},0,false).baseSteps,2);
  assert.equal(attackTerms({effect:'steal',value:30},2,false,.5).stealVal,25);
});
