// Il banco storico conserva gradi interi 0..4, una sola mano e nessun impianto.
// L'adattatore traduce il dito in uso per le funzioni di gioco e riporta il
// risultato sul modello numerico. I danni da Mania non passano al dito vicino.
import {drawVices,pickVice} from "../src/utils/vices.js";
import {chooseMania,finishMania,maniaFactor,counterSignState,resolveSeal} from "../src/utils/mania.js";
import {ticketExtras,creditExtras} from "../src/utils/ticketExtras.js";
import {NAIL_ORDER} from "../src/data/nails.js";
import {redeemGold} from "../src/utils/gold.js";
import {roundMoney} from "../src/utils/money.js";

const wallet=["scarto","rito"];
export const policies={
  base:{label:"Rifiuta Vizi e patti",prefer:[],mania:"mai"},
  vizi:{label:"Carta straccia, poi Scaramanzia",prefer:wallet,mania:"mai"},
  cauto:{label:"Vizi e solo ×2 con almeno 12 stati vivi",prefer:wallet,mania:"cauto"},
  sempre:{label:"Vizi e ogni patto fino a ×4",prefer:wallet,mania:"sempre"},
  parata:{label:"Vizi e parata anche sui colpi leggeri",prefer:wallet,mania:"mai",parry:true},
  ripicca:{label:"Ripicca prioritaria e parata anche sui colpi leggeri",prefer:["ripicca",...wallet],mania:"mai",parry:true},
};
export const extraPolicies={
  terzo:{label:"Controfirma quando si può attivare Oro e restano almeno 8 stati vivi",prefer:wallet,mania:"terzo",double:true},
  doppia:{label:"Ogni patto, controfirma quando disponibile",prefer:wallet,mania:"sempre",double:true},
  oro:{label:"Controfirma solo con tre timbri e almeno 8 stati vivi, altrimenti rifiuta",prefer:wallet,mania:"oro",double:true},
  firma:{label:"Solo il primo patto con almeno 12 stati vivi, controfirma quando disponibile",prefer:wallet,mania:"cauto",double:true},
};
export function chooseAfterBoss(p){
  // L'ultima offerta passa alla run successiva. Le simulazioni ripartono
  // sempre da zero, senza dare quel Vizio alla partita appena conclusa.
  const viceOffers=drawVices(p);
  const desired=p.policy.prefer.find(id=>viceOffers.some(v=>v.id===id));
  const next=pickVice({...p,viceOffers},desired??null);
  p.vices=next.vices;
}
export function collect(p,card,total,nextWins){
  const extra=ticketExtras(p,card,total);
  const paid=creditExtras(redeemGold({...p,money:roundMoney(p.money+total),consecutiveWins:nextWins},total),extra);
  const activeNail=p.nails.findIndex(Boolean);
  if(activeNail<0)throw Error("Non si può grattare a partita finita");
  const nails=p.nails.map(n=>({state:NAIL_ORDER[n]}));
  const factor=maniaFactor(p);
  let next=finishMania({...paid,nails,activeNail},{profit:total>card.paid,receipt:{prize:total}},
    (n,hits)=>({state:NAIL_ORDER[Math.max(0,NAIL_ORDER.indexOf(n.state)-hits)]}));
  let numeric=next.nails.map(n=>NAIL_ORDER.indexOf(n.state));
  const hp=numeric.reduce((sum,n)=>sum+n,0);
  if(next.maniaOffer!=null && hp && p.policy.mania==="sigilli"){
    next=resolveSeal(next,hp<8?"pass":Math.random()<.5?"win":"hit");
    numeric=next.nails.map(n=>NAIL_ORDER.indexOf(n.state));
  }else if(next.maniaOffer!=null && hp){
    const accept=p.policy.mania==="sempre" || (p.policy.mania==="cauto" && hp>=12 && next.maniaOffer===0);
    const candidate=next.nails.reduce((best,n,i)=>counterSignState(next,i) && (best==null||numeric[i]>numeric[best])?i:best,null);
    const gold=((p.policy.mania==="oro"&&next.goldStamps>=3)||(p.policy.mania==="terzo"&&next.goldStamps>=2))&&hp>=8&&candidate!=null;
    const sign=(accept||gold)&&p.policy.double?candidate:null;
    next=chooseMania(next,accept||gold,sign);
    if(sign!=null){
      numeric=next.nails.map(n=>NAIL_ORDER.indexOf(n.state));
      next.signs=(next.signs||0)+1;
    }
  }
  if(!numeric[activeNail])p.wear[activeNail]=0;
  Object.assign(p,next,{nails:numeric,equippedGrattatore:null,fortune:0});
  p.stampGains=(p.stampGains||0)+Number(!!extra.stamp);
  p.refunds=(p.refunds||0)+(extra.refund||0);
  if(factor>1)p.maxMania=Math.max(p.maxMania||0,factor);
}
