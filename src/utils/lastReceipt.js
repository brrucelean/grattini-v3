import { fmtMoney } from "./money.js";
import { NAIL_INFO } from "../data/nails.js";

const living = p => p.nails.filter(n=>n.state!=="morta").length;

// Snapshot immediately around the pact charge. The ordinary card penalty has
// already happened, so a preceding death cannot be attributed to GrattaMania.
// Ticket history is written at different times by the two kinds of table.
export function stampPact(prev, next, target, hits, receipt){
  const before=prev.nails[target], after=next.nails[target];
  if(!before || !after)return next;
  const alive=living(prev);
  const lastPact={
    factor:(hits+1)*(prev.counterSign?2:1), alive,
    ...(prev.counterSign?{counterSign:prev.counterSign}:{}),
    name:receipt?.name||null,
    prize:Number.isFinite(receipt?.prize)?receipt.prize:null,
    before:before.state, after:after.state,
    ended:alive>0 && living(next)===0,
  };
  return {...next,lastPact};
}

const label=state=>NAIL_INFO[state]?.label||"—";
export function pactRows(pact){
  if(pact.seal==="win")return [["Sigillo ×3",pact.prize?"Incassato":"Rimasto in tasca"],...(pact.prize?[["Premio finale","€"+fmtMoney(pact.prize)]]:[])];
  if(pact.seal==="hit")return [["Unghie prima del colpo",String(pact.alive)],["Sigillo −1",pact.shield|| (pact.before===pact.after?"Colpo assorbito":label(pact.before)+" → "+label(pact.after))]];
  return [
    ["Prima del danno",pact.alive===1?"1 unghia viva":pact.alive+" unghie vive"],
    ["Patto accettato","×"+pact.factor],
    ...(pact.prize==null ? [] : [["Premio","€"+fmtMoney(pact.prize)]]),
    ...(pact.counterSign?[["Controfirma · "+pact.counterSign.label,label(pact.counterSign.before)+" → "+label(pact.counterSign.after)]]:[]),
    ["Unghia",label(pact.before)+" → "+label(pact.after)],
  ];
}

export function finalQuote(p,s) {
  const patto=p.lastPact;
  if(patto?.ended){
    if(p.items?.includes("cremaRinforzante"))return "Quella crema nello zaino la tenevi per i nipoti?";
    if(patto.seal==="hit")return "Un sigillo, un dito. Potevi passare e tenerti la mano.";
    if(patto.prize===0)return "Zero per "+patto.factor+" fa sempre zero. Il dito invece lo paghi.";
    if(patto.prize>0)return "Hai vinto €"+fmtMoney(patto.prize)+". Dimmi un po’ con che dito li conti adesso.";
    return "Il patto lo puoi rifiutare. I soldi già presi restano tuoi.";
  }
  if(p.items?.includes("sieroRicrescita"))return "Avevi il siero nello zaino. La prossima volta fai ricrescere un’unghia finché sei in tempo.";
  if(p.items?.includes("cremaRinforzante"))return "Quella crema la tenevi per i nipoti? La prossima volta, tre danni li prende lei.";
  if(p.items?.includes("cerotto"))return "Hai portato a spasso un cerotto. Prova a metterlo prima che l’unghia muoia.";
  if((p.peakMoney||s.balance)>=5000)return "Hai fatto saltare il banco. E ora devo pure ricucirmi il cappotto.";
  if((p.goldStamps||0)>=3)return "La tessera era piena. Ti mancava un biglietto vincente per incassare l’oro.";
  if(p.grattatori?.some(g=>g.id==="bottone"&&g.usesLeft>0))return "Hai ancora un bottone nello zaino. Vale un biglietto intero senza usura.";
  if(s.combatsWon>0)return "Ogni tanto lascia che sia l’altro a farsi male. Sul verde, la parata restituisce il colpo.";
  return "Domani riapro presto. Se passi, porta ago e filo. Sto finendo i bottoni.";
}
