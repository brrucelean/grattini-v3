import {stampPact} from "./lastReceipt.js";
// La febbre attraversa le tappe. Un patto è vincolato a un solo biglietto.
export const maniaFactor=p=>p?.grattaMania?2+(p.grattaManiaTurns||0):1;
export const resetFever=p=>({...p,fever:0,feverProfit:false,maniaOffer:null,grattaMania:false,grattaManiaTurns:0});
export function chooseMania(p,accept){
  if(p.maniaOffer==null)return p;
  if(!accept)return {...resetFever(p),consecutiveWins:0};
  return {...p,grattaMania:true,grattaManiaTurns:p.maniaOffer,maniaOffer:null};
}
export function finishMania(p,{profit=false,abandoned=false,wash=false,target=p.activeNail,receipt=null}={},damage){
  if(p.grattaMania){
    const hits=maniaFactor(p)-1;
    const nails=p.nails.slice();
    if(nails[target] && nails[target].state!=="morta")nails[target]=damage(nails[target],hits);
    let activeNail=p.activeNail;
    if(nails[activeNail]?.state==="morta"){
      const next=nails.findIndex(n=>n.state!=="morta");
      if(next>=0)activeNail=next;
    }
    const settled=stampPact(p,{...p,nails,activeNail,grattaMania:false,grattaManiaTurns:0},target,hits,receipt);
    return hits===3 || wash ? {...resetFever(settled),consecutiveWins:0} : {...settled,maniaOffer:hits};
  }
  if(wash)return resetFever(p);
  if(abandoned||p.maniaOffer!=null)return p;
  const feverProfit=!!p.feverProfit||profit;
  const fever=Math.min(feverProfit?6:5,(p.fever||0)+(profit?2:1));
  return {...p,fever,feverProfit,maniaOffer:fever===6?0:null};
}
