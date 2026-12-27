import test from "node:test";
import assert from "node:assert/strict";
import {checkNote,uvLeft,uvTwin,mintNotes,dragonTeeth,bite,offerings,catMiss,catLeader} from "../src/utils/nightGames.js";
import {generateCard,matchWinSymbol} from "../src/utils/card.js";
import {generateLabirintoGrid} from "../src/utils/map.js";

test("Porta Sfortuna: due coppie e jolly non fanno poker. Stesso simbolo nel conto e nella ricevuta",()=>{
  const cells=["⭐","⭐","🍀","🍀","✨"].map(symbol=>({symbol,scratched:true,isJolly:symbol==="✨"}));
  assert.equal(matchWinSymbol(cells,4),null);
  assert.deepEqual(catLeader(cells),["🍀",2]);
  assert.match(catMiss(cells),/^2 quadrifogli \+ 1 jolly = 3 su 4/);
  assert.equal(matchWinSymbol([...cells,cells[2]],4),"🍀");
});

test("UV: nove posizioni, importi milionari sempre falsi, serie e premio coerenti",()=>{
  for(let i=0;i<500;i++){
    const c=generateCard("fintoMilionario",0,0,i%3===0);
    const notes=mintNotes(c);
    assert.equal(notes.length,9);
    const candidates=notes.filter(n=>!n.isItem&&!n.offset);
    assert.equal(candidates.length,5);
    assert.equal(candidates.filter(n=>n.real).length,1);
    assert.equal(candidates.filter(n=>n.amount>=18).length,3);
    assert.equal(candidates.filter(n=>n.amount>=2&&n.amount<=7).length,2);
    assert.equal(new Set(candidates.map(n=>n.amount)).size,5);
    if(!c.isWinner) assert.ok(candidates.find(n=>n.real).amount<=7);
    assert.equal(notes.filter(n=>n.isItem).length,c.cells.filter(n=>n.isItem).length);
    for(const n of notes.filter(n=>!n.isItem)){
      assert.equal(n.serial.startsWith("AB-"),n.real);
      if(n.real) assert.ok(!n.offset && n.amount<=46);
      if(n.amount>46) assert.equal(n.real,false);
    }
    if(c.isWinner) assert.ok(notes.some(n=>n.real && n.amount===c.prize));
  }
});

test("Drago: esiste una via completa anche con oggetto, il malocchio toglie due fuochi",()=>{
  for(let i=0;i<200;i++){
    const c=generateCard("boccaDrago");
    const teeth=dragonTeeth(c);
    assert.equal(teeth.length,12);
    const fire=teeth.filter(t=>t.kind==="fire");
    const calm=teeth.filter(t=>t.kind==="incense");
    assert.equal(fire.length,4);
    assert.equal(calm.length,3);
    assert.equal(dragonTeeth(c,true).filter(t=>t.kind==="fire").length,2);
    assert.equal(teeth.filter(t=>t.isItem).length,c.cells.filter(t=>t.isItem).length);
    const order=[fire[0],calm[0],fire[1],calm[1],fire[2],calm[2],fire[3],...teeth.filter(t=>!["fire","incense"].includes(t.kind))];
    const end=order.reduce((state,tooth)=>bite(state,tooth),{gold:0,heat:0});
    assert.equal(end.heat,1);
    assert.ok(end.loot>0 && end.loot<=155);
  }
});

test("Drago: il rubino copre anche oro futuro, il secondo fuoco azzera il bottino salvo scudo",()=>{
  const state=bite({heat:1,gold:12},{kind:"ruby"});
  assert.equal(bite(state,{kind:"gold",amount:5}).loot,34);
  assert.equal(bite(state,{kind:"fire"}).loot,0);
  assert.equal(bite(state,{kind:"fire"},true).loot,24);
  assert.equal(bite(state,{kind:"incense"}).heat,0);
});

test("Patto: mai l’unghia attiva, morta, con impianto o oggetto, al massimo due",()=>{
  const nails=Array.from({length:5},()=>({state:"sana"}));
  const player={activeNail:4,nails};
  assert.deepEqual(offerings(player),[3,2]);
  nails[3].state="morta";nails[2].implant="sacra";nails[1].heldItem="cerotto";
  assert.deepEqual(offerings(player),[0]);
  nails[0].state="morta";
  assert.deepEqual(offerings(player),[]);
});

test("Labirinto: scorciatoia sulla stessa via, niente cicli o salti fuori griglia",()=>{
  for(let i=0;i<250;i++){
    const {grid,route}=generateLabirintoGrid(true);
    assert.equal(route[0],"0,0");
    assert.equal(route.at(-1),"3,3");
    assert.equal(new Set(route).size,route.length);
    for(let n=0;n<route.length-1;n++){
      const [r,c]=route[n].split(",").map(Number);
      const [y,x]=route[n+1].split(",").map(Number);
      assert.equal(Math.abs(r-y)+Math.abs(c-x),1);
      if(grid[r][c]!=="💀") assert.equal(grid[r][c],y>r?"↓":y<r?"↑":x>c?"→":"←");
    }
  }
});

test("UV: un BA visibile non costa una verifica né la prima Carta carbone",()=>{
  const t=Array.from({length:9},(_,i)=>({scratched:true,offset:i===0}));
  assert.equal(uvTwin(t,8,"carbone"),-1);
  assert.equal(checkNote(t,0,"carbone"),t);
  assert.equal(uvLeft(t),3);
  assert.equal(uvTwin(t,1,"carbone"),7);
  const scanned=checkNote(t,1,"carbone");
  assert.ok(scanned[7].echo);
  assert.equal(uvLeft(scanned),2);
});

test("UV: quando la Carta carbone trova l’AB, la lampada non consuma altre cariche",()=>{
  const t=Array.from({length:9},(_,i)=>({scratched:true,real:i===8}));
  const checked=checkNote(t,0,"carbone");
  assert.ok(checked[8].echo&&checked[8].real);
  assert.equal(uvLeft(checked),2);
  assert.equal(checkNote(checked,1,"carbone"),checked);
});
