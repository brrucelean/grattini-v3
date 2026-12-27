import test from "node:test";
import assert from "node:assert/strict";
import {duelNotice,duelRisk,nailImpact} from "../src/utils/duelNotice.js";
const theft={category:"COMBATTIMENTO",effect:"stealMoney",value:30};
const smash={category:"COMBATTIMENTO",effect:"damageNail"};
const options={fury:0,elite:false,shield:12};
const hand=new Set(["DIFESA","DENARO","COMBATTIMENTO"]);

test("Furto, massimale e valore attuale restano distinti, anche con parata parziale",()=>{
  assert.equal(duelNotice(theft,options,hand.size,hand).headline,"Furto fino a €30 · ora €3");
  assert.deepEqual(duelRisk(theft,options,8),{theft:true,limit:30,full:8,partial:8});
  assert.deepEqual(duelRisk({...theft,effect:"steal"},{...options,fury:2,theftMultiplier:.5},27),{theft:true,limit:25,full:25,partial:13});
  assert.equal(duelRisk(theft,{...options,firstShield:true},40).full,30);
});
test("L’avviso rispetta Furia, armatura, protezione e mosse di risposta disponibili",()=>{
  const opts={fury:2,elite:true,armor:true};
  assert.deepEqual(duelRisk(smash,opts,0),{theft:false,full:4,partial:0,baseSteps:5});
  for(const key of ["immune","firstShield"])assert.equal(duelRisk(smash,{...opts,[key]:true},0).full,0);
  assert.match(duelNotice(smash,options,0,hand,true).reply,/Senza parata/);
  assert.match(duelNotice(smash,options,0,new Set(["DENARO"])).reply,/Nessuna Parata/);
  assert.equal(duelNotice({category:"DENARO",value:80},opts,0,hand).headline,"In furia, niente cura");
  assert.equal(duelNotice({category:"DIFESA"},options,0,hand).headline,"Scudo +12");
});
test("L’esito conta i cali effettivi passando al dito successivo, senza mutare la mano",()=>{
  const before=[{state:"marcia",cremaHP:1},{state:"sana"}];
  const result=nailImpact(before,3,n=>n.cremaHP?{...n,cremaHP:0}:{...n,state:n.state==="marcia"?"morta":"graffiata"});
  assert.equal(result.hits,2);
  assert.equal(result.nails[1].state,"graffiata");
  assert.equal(before[0].cremaHP,1);
});
