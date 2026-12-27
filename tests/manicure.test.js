import test from "node:test";
import assert from "node:assert/strict";
import {showManicure} from "../src/utils/showcase.js";
import {ALL_IMPLANTS_META} from "../src/data/items.js";
import {sideGroups} from "../src/utils/handSide.js";
test("Scenario · dieci finiture e alluce Kawaii con bonus integro",()=>{
  const nails=Array.from({length:11},(_,i)=>({state:i===5?"piede":"sana",hand:i===5?"piede":i>5?"sx":"dx"}));
  const p={nails,activeNail:0,equippedGrattatore:{id:"bottone"}};
  const next=showManicure(p);
  assert.deepEqual(next.nails[5],{...nails[5],kawaiiToe:true,cremaHP:3});
  assert.deepEqual(sideGroups(next.nails),sideGroups(nails));
  assert.equal(next.nails[next.activeNail].implant,"oro");
  assert.equal(next.equippedGrattatore,null);
  for(const {id,uses} of ALL_IMPLANTS_META){
    assert.equal(next.nails.find(n=>n.implant===id)?.implantUses,uses);
  }
  for(const state of ["polliceVerde","unghiaNera","kawaii"])assert(next.nails.some(n=>n.state===state));
  assert.equal(nails[1].implant,undefined);
  assert.equal(p.equippedGrattatore.id,"bottone");
});


test("Crema sulla pelle · tre colpi prima dello smalto",async t=>{
  // Il registro degli sprite in nail.js richiede la trasformazione di import.meta.glob.
  const {createServer}=await import("vite");
  const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
  t.after(()=>vite.close());
  const {degradeNailObj}=await vite.ssrLoadModule("/src/utils/nail.js");
  const {nails}=showManicure({nails:Array.from({length:5},()=>({state:"sana"}))});
  let n=nails[3];
  for(const hp of [3,2,1,0]){
    assert.equal(n.cremaHP,hp);
    assert.equal(n.smalto,3);
    assert.equal(n.state,"kawaii");
    n=degradeNailObj(n);
  }
  assert.equal(n.smalto,2);
});
