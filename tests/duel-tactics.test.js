import test from "node:test";
import assert from "node:assert/strict";
import {generateCombatHand, generateCombatCard} from "../src/utils/combat.js";
import {ENEMY_COMBAT_POOLS} from "../src/data/combat.js";
import {duelNotice,duelRisk} from "../src/utils/duelNotice.js";
import {gloveShield, previewTactic, markedCards} from "../src/utils/duelTactics.js";

const cards=Object.fromEntries(markedCards().map(c=>[c.mark,c]));
const {carica,revoca,affondo,rilancio,spina,taglia}=cards;
const attack={category:"COMBATTIMENTO",effect:"damageNail"};
const options={immune:true,elite:false,fury:0};
const hand=new Set(["COMBATTIMENTO","DIFESA","DENARO"]);

test("Duello · ogni mano da nove ha sei mosse distinte e almeno due carte per famiglia",()=>{
  for(let i=0;i<200;i++){
    const deal=generateCombatHand(9);
    assert.equal(deal.length,9);
    assert.equal(new Set(deal).size,9);
    assert.deepEqual(new Set(deal.map(c=>c.mark)),new Set(Object.keys(cards)));
    for(const family of hand)assert.ok(deal.filter(c=>c.category===family).length>=2);
    for(const card of deal)assert.equal(card.category,cards[card.mark].category);
  }
  assert.equal(generateCombatHand(5).length,5);
});

test("Ogni rivale varia i primi tre scambi anche quando il caso ripete sempre la stessa mossa",()=>{
  const rng=Math.random;
  try {
    for(const fixed of [.10,.51,.87]){
      Math.random=()=>fixed;
      for(const [name,pool] of Object.entries(ENEMY_COMBAT_POOLS)){
        const {cells}=generateCombatCard(false,name);
        assert.equal(cells.length,name==="Il Napoletano"?4:3);
        assert.ok(new Set(cells.slice(0,3).map(c=>c.category)).size>=2);
        for(const c of cells)assert.ok(pool[c.category].some(move=>move.name===c.name));
      }
    }
  } finally {Math.random=rng;}
});

test("Revoca interrompe solo lo scudo o la cura in corso, anche in Furia lo scudo si può fermare",()=>{
  for(const fury of [0,2]){
    assert.equal(previewTactic(revoca,{move:{category:"DIFESA"},fury}).cancel,true);
    assert.equal(previewTactic(revoca,{move:{category:"DENARO"},fury}).cancel,!fury);
    assert.equal(previewTactic(revoca,{move:attack,fury}).cancel,false);
  }
});

test("Carica funziona solo sulla carta immediatamente successiva e Affondo ignora lo scudo senza consumarlo",()=>{
  assert.equal(previewTactic(affondo).bonus,0);
  assert.equal(previewTactic(affondo).pierce,false);
  const state={previous:carica,shield:26};
  const hit=previewTactic(affondo,state);
  assert.equal(hit.bonus,12);
  assert.equal(hit.pierce,true);
  assert.equal(state.shield,26);
  assert.equal(previewTactic(rilancio,state).bonus,12);
  assert.equal(previewTactic(rilancio,{previous:revoca,loot:12}).bonus,0);
  assert.match(previewTactic(carica,{last:true}).text,/nessun bonus/);
});

test("Rilancio impegna esattamente €10 solo se seguono un Premio e il bottino basta",()=>{
  for(const loot of [0,9,10,75]){
    const effect=previewTactic(rilancio,{previous:spina,loot});
    assert.equal(effect.cost,loot>=10?10:0);
    assert.equal(effect.bonus,loot>=10?14:0);
    assert.equal(effect.active,loot>=10);
  }
  assert.equal(previewTactic(rilancio,{loot:70}).cost,0);
});

test("Una Parata apre Spina anche senza Attacchi. Un Attacco apre Taglia",()=>{
  assert.equal(previewTactic(spina,{previous:revoca}).direct,12);
  assert.equal(previewTactic(spina,{previous:affondo}).direct,0);
  assert.equal(previewTactic(taglia,{previous:affondo}).cash,8);
  assert.equal(previewTactic(taglia,{previous:revoca}).cash,0);
  assert.equal(previewTactic(taglia).active,false);
});

test("Il guanto evita il danno. Solo un colpo fisico lasciato passare attiva lo scudo rivale",()=>{
  const risk=duelRisk(attack,options,21);
  assert.equal(risk.full,0);
  assert.equal(gloveShield(options,risk,"miss"),8);
  assert.match(duelNotice(attack,options,21,hand).headline,/8 scudo/);
  for(const quality of ["perfect","good"])assert.equal(gloveShield(options,risk,quality),0);
  for(const key of [{immune:false},{firstShield:true}])assert.equal(gloveShield({...options,...key},risk,"miss"),0);
  const theft=duelRisk({...attack,effect:"stealMoney",value:25},options,21);
  assert.equal(theft.full,21);
  assert.equal(gloveShield(options,theft,"miss"),0);
});
