// Prova del solo biglietto. Nessun bonus di bioma, unghia o attrezzo.
// Un giocatore attento lascia per ultimo il dente che emette fumo.
import {generateCard} from "../src/utils/card.js";
import {dragonTeeth,bite} from "../src/utils/nightGames.js";

const runs=40000;
const plans=[
  {name:"Primo allarme o €30",min:1,cap:30},
  {name:"Allarme da €20 o €40",min:20,cap:40},
  {name:"Allarme da €30 o €40",min:30,cap:40},
  {name:"Fino all’ultimo dente",min:Infinity,cap:Infinity},
];
const payouts=plans.map(()=>0);
let cleared=0;
for(let n=0;n<runs;n++){
  const teeth=dragonTeeth(generateCard("boccaDrago")).sort((a,b)=>Number(a.smoke)-Number(b.smoke));
  const taken=plans.map(()=>0);
  let p={heat:0,gold:0,loot:0,ruby:false};
  for(const tooth of teeth) {
    p=bite(p,tooth);
    if(p.heat===2) break;
    plans.forEach(({min,cap},i)=>{
      if(!taken[i] && ((p.heat===1 && p.loot>=min) || p.loot>=cap)) taken[i]=p.loot;
    });
  }
  if(p.heat<2) cleared++;
  taken.forEach((v,i)=>payouts[i]+=v || p.loot);
}
console.table(plans.map(({name},i)=>({strategia:name,incassoMedio:(payouts[i]/runs).toFixed(2)})));
console.log("Denti d’oro",cleared,"su",runs);
