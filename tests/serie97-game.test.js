import test from "node:test";
import assert from "node:assert/strict";
import { precisionStroke, rankFates, nextStep, ticketSettlement, payingCells } from "../src/utils/ticketPlay.js";
import { creditMinigame, openLedger, recordBalance, recordTicket } from "../src/utils/runLedger.js";
import { generateCombatCard } from "../src/utils/combat.js";
import { ENEMY_COMBAT_POOLS } from "../src/data/combat.js";
import { BIOMES } from "../src/data/biomes.js";
import { lineFor } from "../src/components/broker/ledger.js";

test("Poveraccio: precisione nei due versi, niente bonus partendo dal centro o uscendo dalla fascia", () => {
  const swipe = points => points.reduce((s,[x,y=.5])=>precisionStroke(s,x,y),null).complete;
  assert.ok(swipe([[.08],[.5],[.47],[.85]]));
  assert.ok(swipe([[.96],[.58],[.12]]));
  assert.ok(!swipe([[.48],[.92]]));
  assert.ok(!swipe([[.06],[.55,.8],[.9]]));
  assert.ok(!swipe([[.06],[.65],[.23],[.9]]));
});

test("Sette e mezzo: sul sette soltanto le figure fanno centro", () => {
  const fates=rankFates(7);
  assert.deepEqual(fates.filter(f=>f.result==="exact").map(f=>f.rank),["J","Q","K"]);
  assert.equal(fates.filter(f=>f.result==="bust").length,7);
  assert.equal(rankFates(6.5)[0].result,"exact");
});

test("Labirinto: anticipa una sola casella valida senza scoprirla", () => {
  const maze={pos:[0,0],grid:[["→","💀"],["🏆"]],revealed:new Set(["0,0"])};
  assert.deepEqual(nextStep(maze),{key:"0,1",safe:false,exit:false});
  assert.equal(maze.revealed.size,1);
  maze.grid[0][0]="↓";
  assert.deepEqual(nextStep(maze),{key:"1,0",safe:true,exit:true});
  maze.revealed.add("1,0");
  assert.equal(nextStep(maze),null);
  maze.grid[0][0]="←";
  assert.equal(nextStep(maze),null);
});

test("Il premio esposto coincide con il saldo dopo ogni arrotondamento", () => {
  const context={player:{consecutiveWins:2,clipViraleActive:true},currentBiome:2,returnScreen:"streamerMap"};
  const result=ticketSettlement(10,"fortunaFlash",context);
  assert.equal(result.total,36.3);
  assert.deepEqual(result.steps.map(s=>s.delta),[5,15,3,3.3]);
  assert.equal(ticketSettlement(10,"fortunaFlash",{...context,returnScreen:"introScratch"}).total,10);
  assert.equal(ticketSettlement(0,"fortunaFlash",context).total,0);
});

test("Si accendono i simboli paganti e i soli jolly necessari", () => {
  const cells=["x","x","x","j","y","x"].map((symbol,i)=>({symbol,scratched:i!==5,isJolly:i===3,isTrap:i===1}));
  assert.deepEqual(payingCells(cells,{matchNeeded:3},"x",[3,2,1,0]),[3,2,0]);
  assert.deepEqual(payingCells(cells,{matchNeeded:2},"x",[3,2,1,0]),[2,0]);
});

test("Prestiti, rimborso, giocata e vincita restano movimenti separati", () => {
  let p={money:10};
  const move=patch=>p=recordBalance(p,{...p,...patch});
  move({money:60,brokerLoan:80});
  move({money:59});
  move({money:109});
  move({money:29,brokerLoan:0});
  assert.deepEqual(p.runLedger,{openingMoney:10,moneySpent:1,moneyEarned:50,borrowed:50,repaid:80});
  assert.equal(openLedger({money:50,bossDebt:80}).openingMoney,0);
});

test("Un minigioco registra una voce nella cronologia anche se il premio è zero", () => {
  const card={id:"labirinto",name:"Labirinto"};
  const p=creditMinigame({money:3.75},card,12);
  const end=creditMinigame(p,card,0);
  assert.equal(p.grattedCards.length,1);
  assert.equal(end.money,15.75);
  assert.deepEqual(end.grattedCards.map(c=>c.isWinner),[true,false]);
  const start={cardsScratched:0,scratchWins:0,scratchLosses:0};
  assert.deepEqual(recordTicket(recordTicket(start,true,12),false),{cardsScratched:2,scratchWins:1,scratchLosses:1,bestPrize:12});
});

test("Ogni boss annuncia tutti gli ordini, incluso il quarto del Napoletano", () => {
  const patterns={COMBATTIMENTO:/^(Unghia −|Furto fino a €)\d+$/,DIFESA:/^Scudo \+20$/,DENARO:/^Vita \+\d+$/};
  assert.equal(BIOMES.length,4);
  for(const {boss} of BIOMES){
    assert.equal(generateCombatCard(false,boss).cells.length,boss==="Il Napoletano"?4:3);
    for(const [category,pool] of Object.entries(ENEMY_COMBAT_POOLS[boss])){
      for(const card of pool){
        const line=lineFor({...card,category},{fury:0,elite:false,shield:20});
        assert.match(line,patterns[category],boss+" / "+card.name);
      }
    }
  }
});
