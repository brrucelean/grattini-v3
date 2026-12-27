import {keepFavor} from "./npcFavors.js";
import {MAX_ITEMS} from "../data/theme.js";
import {ticketPair,isLinked} from "./ticketSynergies.js";
import {seriesOffer,earnSeries} from "./cut.js";
import {makeGrattatore} from "../data/items.js";
import {hasVice} from "./vices.js";
import {effectiveFortuneOf} from "./fortune.js";
import {fmtMoney,roundMoney} from "./money.js";
const basePetals=p=>Math.max(0,Math.min(4,effectiveFortuneOf(p)));
export const petalsPerLoss=p=>Math.min(4,basePetals(p)+Number(isLinked(p,"serra")));
export const luckHint=p=>"Ogni biglietto pagato perso dà "+petalsPerLoss(p)+" petali. A 4 recuperi il prezzo, massimo €25. Non consumi Oro o Clip.";
// Il visore e la cassa leggono lo stesso esito. Nessun tiro fatto al render.
export function ticketExtras(p,card,amount,{intro=false,abandoned=false,base=amount}={}) {
  const out={lines:[]};
  if(!p||!card||intro||card.bluffCard||card.isContrabbando)return out;
  const offer=seriesOffer(p,card,{intro,abandoned});
  if(offer){
    Object.assign(out,earnSeries(offer.ids));
    out.lines.push(offer.name+" · "+offer.tip);
  }
  if(amount>0 && card.fortuneHelped && (!card.arcade || card.arcade.pay===base))
    out.lines.push(card.arcade?"Grazie alla Fortuna · premio speciale":"Grazie alla Fortuna · combinazione vincente");
  if(abandoned||amount>0||!(card.paid>0))return out;
  const pair=ticketPair(p,card);
  if(pair?.id==="lira"){
    out.lira=true;
    out.lines.push("Mezza lira · Cerca il Bambino o il Mendicante sulla mappa.");
  }
  if(pair?.id==="rammendo"){
    if((p.items?.length||0)<MAX_ITEMS){
      out.patch=true;
      out.lines.push("Rammendo · Cerotto nello zaino");
    }else out.lines.push("Rammendo · zaino pieno, niente Cerotto");
  }
  if(p.equippedGrattatore?.effect==="revealPath" && card.tier>=3 && ["match","jolly"].includes(card.mechanic)){
    out.spare="bottone";
    out.lines.push("Doppio fondo · la Chiave ha trovato un Bottone per lo zaino");
  }
  if(hasVice(p,"scarto")&&card.paid>=5&&(p.goldStamps||0)<3){
    out.stamp=true;
    out.lines.push("Carta straccia · +1 timbro d’oro");
  }
  const n=petalsPerLoss(p);
  if(pair?.id==="serra"&&n>basePetals(p))out.lines.push(pair.name+" · 1 petalo extra incluso");
  if(n>0){
    const count=(p.petals||0)+n;
    out.petals=count%4;
    if(count>=4){
      out.refund=Math.min(card.paid,25);
      out.lines.unshift("Grazie alla Fortuna · €0 → €"+fmtMoney(out.refund)+" di rimborso");
    }else out.lines.unshift("Fortuna · +"+n+" "+(n===1?"petalo":"petali")+" ("+count+"/4)");
  }
  return out;
}
export function creditExtras(p,out){
  if(out.lira)p=keepFavor(p,"lira",true);
  const patch=out.patch&&(p.items?.length||0)<MAX_ITEMS?{items:[...(p.items||[]),"cerotto"]}:{};
  return {...p,...patch,...(out.cutSeries?earnSeries(out.cutSeries):{}),...(out.spare?{grattatori:[...(p.grattatori||[]),makeGrattatore(out.spare)]}:{}),...(out.stamp?{goldStamps:Math.max(p.goldStamps||0,Math.min(3,(p.goldStamps||0)+1))}:{}),...(out.petals!=null?{petals:out.petals}:{}),
    ...(out.refund?{money:roundMoney(p.money+out.refund)}:{})};
}

export function tickSmoke(p){
  if(!(p.sigarettaTicks>0 || p.erbaTicks>0))return p;
  const sigarettaTicks=Math.max(0,(p.sigarettaTicks||0)-1),erbaTicks=Math.max(0,(p.erbaTicks||0)-1);
  const state=p.erbaTicks===1?"polliceVerde":p.sigarettaTicks===1?"unghiaNera":null;
  const nails=state?p.nails.map((n,i)=>i===(p.activeNail??0)&&n.state!=="morta"?{...n,state,scratchCount:0}:n):p.nails;
  return {...p,nails,sigarettaTicks,erbaTicks};
}
export function smokeNote(p) {
  if(p.nails[p.activeNail??0]?.state==="morta")return "";
  return p.erbaTicks===1?"Pollice Verde · premi ×2,5":p.sigarettaTicks===1?"Unghia Nera · premi al 40%":"";
}
