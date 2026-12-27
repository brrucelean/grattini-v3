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
