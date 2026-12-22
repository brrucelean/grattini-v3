import test from "node:test";
import assert from "node:assert/strict";
import { collectRisk, STOP_COUNT } from "../src/utils/collectRisk.js";
import { GRATTATORE_DEFS } from "../src/data/items.js";
import { noiseBand, timbreFor, toolSounds, playTouch } from "../src/utils/touchSound.js";

test("Miliardario: rischio del prossimo gesto, anche con Disco Rotto", () => {
  assert.equal(collectRisk(16), 5/16);
  assert.equal(Math.round(100 * collectRisk(16,true)), 54);
  assert.equal(collectRisk(10), 0.5);
  assert.equal(collectRisk(6,true), 1);
  assert.equal(collectRisk(STOP_COUNT), 1);
  for (let i=16; i>6; i--) {
    assert.ok(collectRisk(i) < collectRisk(i-1));
    assert.ok(collectRisk(i,true) > collectRisk(i));
  }
});

test("Ogni grattatore ha un timbro e una nota crescente in vetrina", () => {
  let prev = 0;
  for (const id of Object.keys(GRATTATORE_DEFS)) {
    assert.ok(toolSounds[id].hz > prev);
    prev = toolSounds[id].hz;
    assert.ok(noiseBand(timbreFor(id)) > 0);
  }
  assert.equal(timbreFor(null), "paper");
});

test("Suono breve, con armonico e arresto anche senza stereo", () => {
  const starts=[], stops=[], peaks=[];
  const param = {setValueAtTime(){}, exponentialRampToValueAtTime(){}, linearRampToValueAtTime(v){peaks.push(v);}};
  const ctx = {
    currentTime:1,
    createGain: () => ({gain:param,connect(){}}),
    createOscillator: () => ({frequency:param,connect(){},start(t){starts.push(t);},stop(t){stops.push(t);}}),
  };
  for (const note of Object.values(toolSounds)) playTouch(ctx,{},note);
  assert.equal(starts.length, Object.keys(GRATTATORE_DEFS).length * 2);
  assert.equal(stops.length, starts.length);
  assert.ok(stops.every((t,i) => starts[i] < t && t < 1.26));
  assert.ok(peaks.every(v => v > 0 && v < .08));
});
