import {fileURLToPath} from "node:url";
// Confronto su stampe identiche, prima di usura, bonus, penali e prezzo.
import {generateCard} from "../src/utils/card.js";
import {playArcade,coverMismatch,cashValue} from "../src/utils/arcadeGames.js";

export function solvePower(s,policy){
  while(s.amount==null){
    const steps=3-s.picks.length;
    const gap=s.target-s.total;
    if(policy==="ritiro"&&cashValue(s))return playArcade(s,"take").amount;
    const row=policy==="centrale"?1:Math.max(0,Math.min(2,Math.floor((gap/steps-1)/2)));
    s=playArcade(s,3*s.picks.length+row);
  }
  return s.amount;
}
export function solveTiles(s,stop=6){
  const indices=s.faces.map((_,i)=>i);
  while(s.amount==null){
    if(s.pairs.length>=stop*2 && cashValue(s))return playArcade(s,"take").amount;
    const known=s.seen.filter(i=>!s.pairs.includes(i)&&!s.up.includes(i));
    const a=s.up[0];
    const next=a==null?known.find(i=>known.some(j=>j!==i&&s.faces[j]===s.faces[i])):known.find(j=>s.faces[j]===s.faces[a]);
    s=coverMismatch(playArcade(s,next??indices.find(i=>!s.seen.includes(i))));
  }
  return s.amount;
}
export function solveWheel(s,risk=false){
  for(const i of [0,1,2])s=playArcade(s,i);
  return playArcade(s,!risk&&cashValue(s)?"take":0).amount;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const n=Number(process.argv[2]||10000);
  let seed=1703;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [id,policies,run] of [["jackpotMix",["centrale","ritiro","mira"],solvePower],["mahjong",[3,4,6],solveTiles],["ruota",[false,true],solveWheel]]){
    const cards=Array.from({length:n},()=>generateCard(id).arcade);
    for(const policy of policies){
      const prizes=cards.map(s=>run(s,policy));
      console.log(id,policy,prizes.reduce((a,b)=>a+b)/n,prizes.filter(Boolean).length/n);
    }
  }
}
