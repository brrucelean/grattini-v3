import {fileURLToPath} from "node:url";
// Confronto su stampe identiche, prima di usura, bonus, penali e prezzo.
import {generateCard} from "../src/utils/card.js";
import {playArcade,cashValue} from "../src/utils/arcadeGames.js";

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
export function solveVault(s,policy="mira"){
  s=playArcade(s,0);
  while(s.amount==null){
    const digit=s.digits[s.open-1];
    const best=Math.max(digit,9-digit);
    if(cashValue(s)&&(policy==="ritiro"||(policy==="mira"&&s.pay*best<=9*cashValue(s))))return playArcade(s,"take").amount;
    s=playArcade(playArcade(s,digit<5?"up":"down"),s.open);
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
  for(const [id,policies,run] of [["jackpotMix",["centrale","ritiro","mira"],solvePower],["mahjong",["ritiro","rischio","mira"],solveVault],["ruota",[false,true],solveWheel]]){
    const cards=Array.from({length:n},()=>generateCard(id).arcade);
    for(const policy of policies){
      const prizes=cards.map(s=>run(s,policy));
      console.log(id,policy,prizes.reduce((a,b)=>a+b)/n,prizes.filter(Boolean).length/n);
    }
  }
}
