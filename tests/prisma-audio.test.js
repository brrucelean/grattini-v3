import test from "node:test";
import assert from "node:assert/strict";
import {musicClock} from "../src/utils/musicClock.js";
import {createMiniCassa} from "../src/utils/miniCassa.js";
import {visualWrapperStyle,visualOf} from "../src/components/tokens/tokenVisuals.js";

test("Prisma · nessun filtro sulla scena, anche con movimento ridotto",()=>{
  const v=visualOf("prisma");
  assert.equal(v.overlay,"crystal");
  for(const reduced of [false,true])assert.deepEqual(visualWrapperStyle(v,reduced),{});
});
test("Il tempo segue il clock audio e non la frequenza dei frame",()=>{
  const beats=[],step=musicClock(.4,t=>beats.push(Math.round(t*1000)));
  for(const t of [0,.03,.19,.28,.31,.51,.73,.77,1.14])step(t);
  assert.deepEqual(beats,[18,418,818,1218]);
  step(15);step(15.01);
  assert.deepEqual(beats.slice(4),[15018]);
  step(null);step(18);
  assert.equal(beats.at(-1),18018);
});
test("Mini cassa · solo percussioni a tempo su temi lenti e boss",()=>{
  for(const heavy of [false,true]){
    const sounds=[],air=[];
    const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
    const node=()=>({connect(){},gain:param,frequency:{...param},stop(t){assert.ok(Number.isFinite(t))},
      start(t){assert.ok(t>=0);if(this.buffer)air.push(t);else sounds.push(this.type)}});
    const ac={sampleRate:44100,createGain:node,createOscillator:node,createBiquadFilter:node,
      createBufferSource:node,createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)})};
    const period=heavy?.2:.4;
    const play=createMiniCassa(ac,node(),period,heavy);
    for(let i=0;i<64;i++)play(i,period*i);
    assert.ok(air.length>80);
    assert.deepEqual([...new Set(sounds)],["sine"]);
    assert.equal(sounds.length,heavy ? 40 : 80);
  }
});

import {dreamChord} from "../src/utils/radioSogno.js";
test("Radio Sogno · accordi con rilascio, nessuna pausa alla fine del ciclo",()=>{
  const voices=[];
  const param={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}};
  const ac={createGain:()=>({gain:param,connect(){}}),createOscillator:()=>({
    frequency:{},connect(){},start(t){this.at=t},stop(t){voices.push([this.at,t,this.frequency.value])}
  })};
  for(let i=0;i<9;i++)dreamChord(ac,{},i*4.8,i);
  assert.equal(voices.length,90);
  assert.ok(voices.every(([a,b,hz])=>a<b && hz>40 && hz<1500));
  for(let i=0;i<8;i++)assert.ok(voices[i*10][1]>voices[(i+1)*10][0]);
  assert.deepEqual(voices.slice(0,10).map(a=>a[2]),voices.slice(-10).map(a=>a[2]));
});
