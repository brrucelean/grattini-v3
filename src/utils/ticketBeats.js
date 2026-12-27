import {buttonPrize} from "./grattatore.js";
import {roundMoney} from "./money.js";

// Non leggere il contenuto delle caselle chiuse. Tutte le combinazioni
// distanti un simbolo sono equivalenti, anche quando si dividono il jolly.
export function openChances(cells,needed){
  const groups=new Map(),wild=[],hidden=[];
  cells.forEach((c,i)=>{
    if(!c.scratched){hidden.push(i);return}
    if(c.isItem||c.isTrap||c.isStop)return;
    if(c.isJolly){wild.push(i);return}
    if(!groups.has(c.symbol))groups.set(c.symbol,[]);
    groups.get(c.symbol).push(i);
  });
  const targets=[],lit=new Set();
  if(hidden.length&&needed>1&&(needed>2||hidden.length===1)){
    for(const [symbol,list] of groups){
      if(list.length+wild.length!==needed-1)continue;
      targets.push(symbol);
      [...list,...wild].forEach(i=>lit.add(i));
    }
  }
  return {targets,lit,last:hidden.length===1?hidden[0]:-1,hasJoker:wild.length>0};
}

export function touristMiss(cells){
  const counts=new Map();
  let joker=false;
  for(const c of cells){
    if(!c.scratched || c.isItem)continue;
    if(c.isJolly){joker=true;continue}
    counts.set(c.symbol,(counts.get(c.symbol)||0)+1);
  }
  if(joker && Math.max(...counts.values())===2){
    return "Coppia + jolly = 3 su 4. Mancava il terzo simbolo uguale.";
  }
  return "Servivano 4 simboli uguali oppure 3 uguali e il jolly.";
}

export function canWarnAboutRot({locked,winFound,scratched,totalCells,protectedByTool,alreadyWarned,rot,counts}){
  return !locked && !winFound && scratched<totalCells && !protectedByTool && !alreadyWarned
    && rot && Object.values(counts).some(v=>v>=2);
}

export function introResult(cards,prizes){
  const winners=prizes.filter(p=>p.prize>0);
  const choosing=cards.length===0 && prizes.length>=3;
  return {winners,choosing,empty:choosing && !winners.length,best:Math.max(0,...winners.map(p=>p.prize))};
}

const tools={doublePrize:2,quadPrize:4,x5teleport:5};
const implants={plastica:.5,ferro:1,oro:1.5,neonato:.5,marcione:.5,baddie:1,sacra:3};
const descriptions={plastica:"Plastica",oro:"Unghia d’oro",neonato:"Neonato",marcione:"Marcione",sacra:"Unghia sacra"};

// Stesso ordine di arrotondamento per l'unghia, lo scontrino e l'accredito.
// La quota base dell’unghia usa euro interi. Dal primo bonus in poi
// ogni passaggio riparte esattamente dai centesimi stampati.
export function localPrize(base,{stake=1,nailMult=1,nailName="Unghia",foot=false,implant,tool,maneki=false}={}){
  const steps=[];
  let current=base/stake;
  function add(label,value,rate){
    if(roundMoney(current)!==roundMoney(value))steps.push({label,from:roundMoney(current),to:roundMoney(value),rate});
    current=roundMoney(value);
  }
  if(stake>1)add("Patto",base,stake);
  if(foot&&base>500)add("Limite del piede",500);
  add(nailName,Math.round(current*nailMult),nailMult);
  if(implants[implant]&&implants[implant]!==1)add(descriptions[implant],current*implants[implant],implants[implant]);
  const factor=tools[tool?.effect];
  if(factor)add(tool.name,current*factor,factor);
  if(maneki)add("Maneki Neko",current*1.1,1.1);
  if(tool?.effect==="bonusChance")add(tool.name,buttonPrize(current,tool.value));
  const prize=Math.max(1,roundMoney(current));
  // Un effetto annullato dall'arrotondamento non deve suonare come un bonus.
  if(steps.length){
    const last=steps.at(-1);
    last.to=prize;
    if(last.to===last.from)steps.pop();
  }
  if(!steps.length&&prize!==roundMoney(base/stake))steps.push({label:"Premio minimo",from:roundMoney(base/stake),to:prize});
  return {prize,steps};
}

export function miniPrize(amount,tool,maneki=false){
  if(!(amount>0))return {prize:0,steps:[]};
  return localPrize(amount,{tool,maneki});
}

export function winSequence(local,settled){
  let total=local.prize;
  return [...local.steps,...settled.steps.map(({label,delta,rate})=>{
    const from=total;
    total=roundMoney(total+delta);
    return {from,to:total,label:label.split(" ×")[0],rate};
  })];
}

// Il Bis si basa solo sui simboli già visibili. Non anticipa mai il risultato.
export function discOffer(card,tool,remaining,targets){
  if(tool?.effect!=="doubleCell" || !targets.length || remaining<1 || remaining>3)return 0;
  if(!(card.paid>0) || card.bluffCard || card.isContrabbando || !(card.matchNeeded>=3))return 0;
  return Math.floor(card.cost/2);
}
