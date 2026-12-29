import {printPower} from "./duelPrint.js";
import {hasRelic} from "./hasRelic.js";
import {roundMoney} from "./money.js";
import {shuffle} from "./random.js";
import {CARD_TYPES} from "../data/cards.js";

const smallTickets=new Set(CARD_TYPES.filter(c=>c.cost<=5).map(c=>c.id));
const bigTickets=new Set(CARD_TYPES.filter(c=>c.tier===4).map(c=>c.id));
const smallBonus=6;

export const VICES=[
  {id:"resti",name:"Spiccioli",art:"vice-resti",desc:"Listino fino a €5? Raddoppi i primi €6 del premio. Su Banco 13 e Il Maledetto perdi il 25%."},
  {id:"ripicca",name:"Ripicca",art:"vice-ripicca",desc:"Raddoppia i danni base della parata perfetta. Gli attacchi diretti perdono il 5%."},
  {id:"rito",name:"Scaramanzia",art:"vice-rito",desc:"+2 Fortuna a mani nude. −1 Fortuna con un grattatore in mano. Conta anche quando compri."},
  {id:"rosso",name:"A sangue",art:"vice-rosso",desc:"Premio ×2 se incassi a mani nude con l’unghia Sanguinante o Marcia. Con la Marcia raddoppi la cifra già ridotta."},
  {id:"scarto",name:"Carta straccia",art:"vice-scarto",desc:"Perdi un biglietto pagato almeno €5 e prendi 1 timbro d’oro. Se lo abbandoni o la tessera è piena, niente timbro."},
];
export const hasVice=(p,id)=>!!p?.vices?.some(v=>v.id===id);

// Scaramanzia e A sangue condividono la stessa rinuncia. Possono sommarsi
// nella partita, ma non costringono a scegliere due volte le mani nude.
const bareHand=v=>v.id==="rito"||v.id==="rosso";
export function drawVices(p){
  const pool=shuffle(VICES.filter(v=>!hasVice(p,v.id)));
  if(pool.length>2 && bareHand(pool[0]) && bareHand(pool[1]))return [pool[0],pool[2]];
  return pool.slice(0,2);
}
export function pickVice(p,id){
  const vice=p.viceOffers?.find(v=>v.id===id);
  if(!p.viceOffers || (id!=null&&(!vice||hasVice(p,id))))return p;
  return {...p,vices:vice?[...(p.vices||[]),vice]:p.vices||[],viceOffers:null};
}
export function applyVicePrizes(p,id,amount,apply){
  if(!(amount>0))return;
  if(hasVice(p,"resti")){
    if(smallTickets.has(id)){
      const bonus=Math.min(amount,smallBonus);
      amount=roundMoney(amount+bonus);
      apply("Spiccioli",amount,amount===2*bonus?2:undefined);
    }else if(bigTickets.has(id)){
      amount=Math.max(1,roundMoney(amount*.75));
      apply("Spiccioli",amount,.75);
    }
  }
  if(hasVice(p,"rosso")&&!p.equippedGrattatore&&["sanguinante","marcia"].includes(p.nails?.[p.activeNail??0]?.state))
    apply("A sangue",amount*2,2);
}
export const viceFortune=p=>hasVice(p,"rito")?(p.equippedGrattatore?-1:2):0;
export const viceCounter=(p,edition)=>printPower(14,edition)*(hasVice(p,"ripicca")?2:1)+(hasRelic(p,"mirrorParry")?7:0);
export const viceAttack=(p,n)=>hasVice(p,"ripicca")?Math.max(1,Math.round(n*.95)):n;
