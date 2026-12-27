import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const script=fileURLToPath(new URL("../scripts/simula-ricchezza.mjs",import.meta.url));
function simulate(...args) {
  const result=spawnSync(process.execPath,[script,"20","9713",...args],{encoding:"utf8"});
  assert.equal(result.status,0,result.stderr);
  return result.stdout;
}

test("Tempismo storico, riproduce le vittorie del banco v8 e v9 a parità di seme",()=>{
  for (const [version,expected] of [["v8",[7,12]],["v9",[14,13]]]){
    const log=simulate(version);
    assert.equal(log,simulate(version,"storico","storico"));
    assert.deepEqual([...log.matchAll(/^Vinte (\d+)\/20 /gm)].map(m=>Number(m[1])),expected);
  }
});

test("Profili di tempismo, la difficoltà del boss restringe il verde e si conservano tutti gli esiti",()=>{
  const output=simulate("v9","tutti","audit");
  const profiles=output.split("\nProfilo ").slice(1);
  assert.equal(profiles.length,4);
  let previous=0;
  for(const [index,profile] of profiles.entries()){
    const [normal,boss]=[...profile.matchAll(/(?:standard|boss) ([\d.]+)%\/([\d.]+)%\/([\d.]+)%/g)].map(m=>m.slice(1).map(Number));
    for(const rates of [normal,boss])assert.ok(Math.abs(rates.reduce((x,y)=>x+y)-100)<.11);
    if(!index)assert.deepEqual(normal,boss);
    else {
      assert.ok(normal[0]>boss[0]);
      assert.ok(normal[2]<boss[2]);
      assert.ok(normal[0]>previous);
      previous=normal[0];
    }
    const counters=profile.match(/^Conteggi .*$/gm);
    assert.equal(counters.length,2);
    for(const line of counters)assert.equal(line.match(/\d+/g).map(Number).reduce((x,y)=>x+y),20);
  }
  assert.ok(output.endsWith(simulate("v9","esperto","audit").split("\nProfilo ")[1]));
});

test("Gli argomenti errati non producono confronti silenziosamente falsati",()=>{
  for(const args of [["v9","inventato"],["v9","esperto","altro"]]){
    const result=spawnSync(process.execPath,[script,"20","9713",...args],{encoding:"utf8"});
    assert.notEqual(result.status,0);
    assert.equal(result.stdout,"");
    assert.match(result.stderr,/non valido/);
  }
});

test("Modello v10, bonus minimo del Bottone anche in apertura e strategia riserva",()=>{
  const log=simulate("v10","abituale","audit","riserva");
  assert.match(log,/Bottone con almeno €1/);
  assert.match(log,/Riserva ·/);
  assert.equal(log.match(/^Conteggi .*$/gm).length,1);
});
