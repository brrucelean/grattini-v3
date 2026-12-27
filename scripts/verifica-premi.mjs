// Scenario ripetibile. Campionamento dei premi base, senza bonus e senza usura.
// Nessuna lettura delle caselle nascoste per decidere quando incassare.
import {generateIntroCards,generateCard,setteEMezzoPrize} from "../src/utils/card.js";
import {mintNotes,dragonTeeth,bite} from "../src/utils/nightGames.js";
import {historicBalance} from "./stampa-storica.mjs";
const prior=process.argv.includes("--prima");
const balance=prior?historicBalance:undefined;
let seed=4447;
Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
function play(c){
  if(c.mechanic==="collect"){
    let sum=0;
    for(const cell of c.cells){
      if(cell.isStop)return 0;
      sum+=cell.value;
      if(sum>=55)break;
    }
    return sum;
  }
  if(c.mechanic==="setteemezzo"){
    let sum=0;
    for(const cell of c.cells){
      sum+=cell.value;
      if(sum>7.5)return 0;
      if(sum>c.bancoTotal)return setteEMezzoPrize(sum,prior?undefined:c.bancoTotal,c.baseAward);
    }
    return 0;
  }
  if(c.id==="fintoMilionario"){
    // Tre cifre dritte più alte, solo fra quelle entro il massimale stampato.
    const options=mintNotes(c).filter(t=>!t.isItem&&!t.offset&&t.amount<=46).sort((a,b)=>b.amount-a.amount);
    return options.slice(0,3).find(t=>t.real)?.amount||0;
  }
  if(c.id==="boccaDrago"){
    let state={heat:0,gold:0,loot:0};
    for(const t of dragonTeeth(c)){
      if(t.smoke)continue;
      state=bite(state,t);
      if(state.heat>=2||state.loot>=40||(state.heat&&state.loot))break;
    }
    return state.loot;
  }
  return c.prize;
}
const n=20000;
for(const id of ["Carmelo","fortunaFlash","setteEMezzo","portaFortuna","puzzle","turistaPerSempre","mahjong","jackpotMix","fintoMilionario","ruota"]){
 seed=4447;
 let hit=0,net=0,total=0;
 for(let i=0;i<n;i++){
   const intro=id==="Carmelo",card=intro?null:generateCard(id,0,0,false,balance);
   const v=intro?Math.max(...generateIntroCards(3,0,balance).map(play)):play(card);
   if(v>0)hit++;
   if(v>(card?.cost||0))net++;
   total+=v;
 }
 console.log(id,"premio %",hit*100/n,"sopra costo %",net*100/n,"premio medio",total/n);
}
