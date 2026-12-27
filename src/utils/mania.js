import {handSide,digitLabel} from "./handSide.js";
import {degradeNailObj} from "./nail.js";
import {stampPact} from "./lastReceipt.js";
// La febbre attraversa le tappe. Un patto è vincolato a un solo biglietto.
// Il moltiplicatore e il danno sono indipendenti. La controfirma costa
// subito uno stato a un secondo dito e non modifica il conto alla fine.
const nextState={sana:"graffiata",graffiata:"sanguinante",sanguinante:"marcia"};
export function counterSignState(p,index){
  const n=p.nails?.[index];
  if(!Number.isInteger(index)||index===p.activeNail||!n||n.implant||n.cremaHP>0||n.smalto>0||handSide(n,index)==="piede"||n.locked)return null;
  return Object.hasOwn(nextState,n.state)?nextState[n.state]:null;
}
export const addsStamp=p=>(p.goldStamps||0)<3;
export const maniaHits=p=>p?.grattaMania?1+(p.grattaManiaTurns||0):0;
export const offerFactor=(step,double=false)=>(step+2)*(double?2:1);
export const maniaFactor=p=>p?.prizeSeal?3:p?.grattaMania?offerFactor(p.grattaManiaTurns||0,!!p.counterSign):1;
export const resetFever=p=>({...p,fever:0,feverProfit:false,maniaOffer:null,grattaMania:false,grattaManiaTurns:0,counterSign:null});
// La beta usa un solo giro. Le vecchie firme rimangono per le simulazioni storiche.
export function resolveSeal(p,result){
  if(p.maniaOffer==null || p.prizeSeal || !["pass","win","hit"].includes(result))return p;
  const cleared={...resetFever(p),sealRead:true};
  if(result==="pass")return cleared;
  const note={seal:result,alive:p.nails.filter(n=>n.state!=="morta").length,before:p.nails[p.activeNail].state};
  if(result==="win")return {...cleared,prizeSeal:true,lastPact:note};
  const nails=p.nails.slice(), index=p.activeNail;
  nails[index]=degradeNailObj(nails[index]);
  const next=nails[index].state==="morta"?nails.findIndex(n=>n.state!=="morta"):index;
  return {...cleared,nails,activeNail:next<0?index:next,sealFatal:next<0,
    lastPact:{...note,after:nails[index].state,ended:next<0,
      shield:p.nails[index].cremaHP>nails[index].cremaHP?"Crema":p.nails[index].smalto>nails[index].smalto?"Smalto":null}};
}

export function chooseMania(p,accept,index=null){
  if(p.maniaOffer==null||p.grattaMania)return p;
  if(!accept)return {...resetFever(p),consecutiveWins:0};
  let nails=p.nails,counterSign=null;
  if(index!=null){
    const after=counterSignState(p,index);
    if(!after)return p;
    const before=nails[index].state;
    nails=nails.slice();
    nails[index]={...nails[index],state:after};
    counterSign={index,label:digitLabel(nails,index),before,after,stamp:addsStamp(p)};
  }
  return {...p,nails,counterSign,...(counterSign?.stamp?{goldStamps:(p.goldStamps||0)+1}:{}),grattaMania:true,grattaManiaTurns:p.maniaOffer,maniaOffer:null};
}
export function finishMania(p,{profit=false,abandoned=false,wash=false,target=p.activeNail,receipt=null}={},damage){
  // Una perdita o l’abbandono non bruciano il sigillo. Lo riscuote solo un premio vero.
  if(p.prizeSeal)return receipt?.prize>0?{...resetFever(p),prizeSeal:false,
    lastPact:{...p.lastPact,seal:"win",name:receipt.name,prize:receipt.prize}}:p;
  if(p.grattaMania){
    const hits=maniaHits(p);
    const nails=p.nails.slice();
    if(nails[target] && nails[target].state!=="morta")nails[target]=damage(nails[target],hits);
    let activeNail=p.activeNail;
    if(nails[activeNail]?.state==="morta"){
      const next=nails.findIndex(n=>n.state!=="morta");
      if(next>=0)activeNail=next;
    }
    const settled=stampPact(p,{...p,nails,activeNail,counterSign:null,grattaMania:false,grattaManiaTurns:0},target,hits,receipt);
    return hits===3 || wash ? {...resetFever(settled),consecutiveWins:0} : {...settled,maniaOffer:hits};
  }
  if(wash)return resetFever(p);
  if(abandoned||p.maniaOffer!=null)return p;
  const feverProfit=!!p.feverProfit||profit;
  const fever=Math.min(feverProfit?6:5,(p.fever||0)+(profit?2:1));
  return {...p,fever,feverProfit,maniaOffer:fever===6?0:null};
}
