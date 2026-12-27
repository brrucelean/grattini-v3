import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOKENS } from "../src/data/tokens.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { VICES } from "../src/utils/vices.js";
import { RELIC_DEFS } from "../src/data/items.js";
import { toothRelic } from "../src/utils/nightGames.js";

test("Ogni pedina, Vizio, reliquia e trofeo ha una sua illustrazione",()=>{
  const keys=[
    ...Object.keys(TOKENS).map(id=>"pedina-"+id),
    ...VICES.map(v=>"vice-"+v.id),
    ...[...Object.keys(RELIC_DEFS),toothRelic.id].map(id=>"item-"+id),
    ...ACHIEVEMENTS.map(t=>"trophy-"+t.id),
  ];
  assert.ok(VICES.every(v=>v.art==="vice-"+v.id));
  const images=keys.map(key=>readFileSync(new URL("../src/assets/img/"+key+".webp",import.meta.url)));
  assert.ok(images.every(b=>b.toString("ascii",8,12)==="WEBP" && b.length>1000));
  assert.equal(new Set(images.map(b=>b.toString("base64"))).size,keys.length);
});
