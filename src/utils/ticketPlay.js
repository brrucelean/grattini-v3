import { sprintReward } from "./carmelo.js";
import {roundMoney} from "./money.js";
import {applyVicePrizes} from "./vices.js";
import {maniaFactor} from "./mania.js";
import {goldFactor} from "./gold.js";
import { CARD_BALANCE } from "../data/cards.js";
import { BIOME_MODIFIERS } from "../data/biomes.js";
import { scratchPrize } from "./tokens.js";

// La striscia argentata accetta entrambi i versi. Coordinate normalizzate
// sulla casella, tolleranza al tremolio, mai una seconda usura per gli errori.
export function precisionStroke(previous, x, y) {
  const valid = y >= .35 && y <= .65;
  if (!previous) return { direction: valid && x <= .20 ? 1 : valid && x >= .80 ? -1 : 0, x, complete:false };
  const direction = valid && (x - previous.x) * previous.direction >= -.065 ? previous.direction : 0;
  return { direction, x, complete: direction === 1 ? x >= .80 : direction === -1 && x <= .20 };
}

// Esiti possibili, mai percentuali calcolate spiando la mano coperta.
export function rankFates(sum) {
  return ["A","2","3","4","5","6","7","J","Q","K"].map((rank,i)=>{
    const total = sum + (i < 7 ? i+1 : .5);
    return {rank, result: total > 7.5 ? "bust" : total === 7.5 ? "exact" : "safe"};
  });
}

const DELTAS = {"→":[0,1],"↓":[1,0],"←":[0,-1],"↑":[-1,0]};
export function nextStep(maze) {
  if (!maze || maze.done) return null;
  const [r,c] = maze.pos;
  const d = DELTAS[maze.grid[r][c]];
  if (!d) return null;
  const row = r+d[0], col = c+d[1], key = row+","+col;
  const cell = maze.grid[row]?.[col];
  if (!cell || maze.revealed.has(key)) return null;
  return {key, safe:cell!=="💀", exit:cell==="🏆"};
}

// Usa la stessa sequenza di arrotondamenti per il visore e per il saldo.
// Il premio locale include già unghia, impianto, attrezzo e reliquie.
export function ticketSettlement(prize, id, {player={},currentBiome=0,returnScreen,paid=0,card,opened}={}) {
  const steps = [];
  if (returnScreen === "introScratch" || !prize) return { total:prize, steps, nextWins:0 };
  let total = prize;
  function apply(label, next, rate) {
    next = roundMoney(next);
    if (total !== next) steps.push({label, delta:roundMoney(next-total), rate});
    total = next;
  }
  applyVicePrizes(player,id,total,apply);
  if(player.grattaMania || player.prizeSeal){
    const factor=maniaFactor(player)/(player.counterSign?2:1);
    apply("GrattaMania ×"+factor,total*factor,factor);
    if(player.counterSign)apply("Controfirma ×2",total*2,2);
  }
  if (returnScreen === "streamerMap") apply("Diretta",roundMoney(total*1.5),1.5);
  const streamerMultiplied = total;
  if (player.clipViraleActive) apply("Clip Virale",total*2,2);
  const biome = BIOME_MODIFIERS[currentBiome]?.prizeBoost;
  if (biome) apply("Vento del Vesuvio",roundMoney(total*(1+biome)),1+biome);
  if (player.tier1PrizeBoostMeta>1 && CARD_BALANCE[id]?.tier===1)
    apply("Monopolio",roundMoney(total*player.tier1PrizeBoostMeta),player.tier1PrizeBoostMeta);
  if (player.tokens) apply("Pedina", scratchPrize(player.tokens,total,{
    isMax:prize >= (CARD_BALANCE[id]?.prizeMax ?? Infinity)
  }));
  const factor=goldFactor(player);
  if(factor>1) apply("Oro ×"+factor,roundMoney(total*factor),factor);
  // Un rimborso non moltiplica la serie, neppure se era il terzo.
  const nextWins=total>paid?(player.consecutiveWins||0)+1:0;
  const streakBonus = Math.min(.5,Math.floor(nextWins/3)*.1);
  if (streakBonus) apply("Serie",roundMoney(total*(1+streakBonus)),1+streakBonus);
  // Il premio di Carmelo è fisso, fuori dalla catena dei moltiplicatori.
  const cinquino = total>0 && card?.id===id ? sprintReward(player,card,currentBiome,opened) : 0;
  if (cinquino) apply(cinquino===8?"Cinquino sprint":"Cinquino",total+cinquino);
  return { total, steps, streamerMultiplied, streakBonus, nextWins, ...(cinquino?{cinquino}:{}) };
}

// Attiva solo i simboli necessari, includendo i jolly e rispettando l'ordine
// di scoperta anche quando le ultime caselle sono state aperte in blocco.
export function payingCells(cells, card, symbol, order) {
  const revealed = [...new Set([...order,...cells.map((_,i)=>i)])]
    .filter(i=>cells[i]?.scratched&&!cells[i].isItem&&!cells[i].isTrap&&!cells[i].isStop);
  if (card.mechanic==="ruota")
    return revealed.filter(i=>revealed.some(j=>j!==i && cells[i].symbol===cells[j].symbol));
  if (!symbol) return revealed;
  const natural = revealed.filter(i=>cells[i].symbol===symbol && !cells[i].isJolly);
  const used = [...natural,...revealed.filter(i=>cells[i].isJolly)].slice(0,card.matchNeeded);
  return revealed.filter(i=>used.includes(i));
}
