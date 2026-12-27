import {roundMoney} from "./money.js";
import {shuffle} from "./random.js";
import {CARD_BALANCE} from "../data/cards.js";

export const VICES=[
  {id:"resti",name:"Spiccioli",art:"item-moneta_argento",desc:"I premi dei biglietti di livello 1 raddoppiano. Quelli di livello 4 perdono un quarto."},
  {id:"ripicca",name:"Ripicca",art:"item-guantoFerro",desc:"La parata perfetta restituisce 28 danni invece di 14. Gli attacchi diretti perdono il 5%."},
  {id:"rito",name:"Scaramanzia",art:"item-cornetto",desc:"A mani nude hai +2 Fortuna. Con un attrezzo in mano hai −1 Fortuna. Anche quando compri."},
  {id:"rosso",name:"A sangue",art:"item-sieroRicrescita",desc:"Se incassi senza attrezzi con l’unghia Sanguinante o Marcia, raddoppi il premio. Conta il dito in uso alla fine."},
  {id:"scarto",name:"Carta straccia",art:"item-timbroVincente",desc:"Ogni biglietto da almeno €5 che chiudi a zero ti dà un timbro d’oro. Vale il prezzo pagato. A tre timbri la tessera è piena."},
];
export const hasVice=(p,id)=>!!p?.vices?.some(v=>v.id===id);
export function drawVices(p){
  return shuffle(VICES.filter(v=>!hasVice(p,v.id))).slice(0,2);
}
export function pickVice(p,id){
  const vice=p.viceOffers?.find(v=>v.id===id);
  if(!p.viceOffers || (id!=null&&(!vice||hasVice(p,id))))return p;
  return {...p,vices:vice?[...(p.vices||[]),vice]:p.vices||[],viceOffers:null};
}
export function applyVicePrizes(p,id,amount,apply){
  const tier=CARD_BALANCE[id]?.tier;
  if(hasVice(p,"resti")&&(tier===1||tier===4)){
    amount=Math.max(1,roundMoney(amount*(tier===1?2:.75)));
    apply("Spiccioli",amount,tier===1?2:.75);
  }
  if(hasVice(p,"rosso")&&!p.equippedGrattatore&&["sanguinante","marcia"].includes(p.nails?.[p.activeNail]?.state))
    apply("A sangue",amount*2,2);
}
export const viceFortune=p=>hasVice(p,"rito")?(p.equippedGrattatore?-1:2):0;
export const viceCounter=p=>hasVice(p,"ripicca")?28:14;
export const viceAttack=(p,n)=>hasVice(p,"ripicca")?Math.max(1,Math.round(n*.95)):n;
