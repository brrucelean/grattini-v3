import { LETTERE } from "../data/art.js";
import { MAX_ITEMS } from "../data/theme.js";
import { addFortune } from "./fortune.js";
import { digitLabel } from "./handSide.js";
import { stripNails } from "./npcEncounters.js";
import { healAliveNails, healDamagedNails, isDamagedNail, applyKawaii } from "./nail.js";

// La promessa stampata sul sigillo e la ricompensa usano la stessa regola.
function enclosure(p) {
  const index=p.nails.findIndex(isDamagedNail);
  if(index>=0) return {
    hint:"Cura l’unghia "+digitLabel(p.nails,index)+".",
    desc:digitLabel(p.nails,index)+" torna Sana. Il cerotto era già nella busta.",
    apply:q=>({...q,nails:healDamagedNails(q.nails,1)})
  };
  if(p.items.length<MAX_ITEMS) return {
    hint:"Nessuna unghia da curare. Conserva un Cerotto.",
    desc:"Nessuna unghia da curare. Hai messo il Cerotto nello zaino.",
    apply:q=>({...q,items:[...q.items,"cerotto"]})
  };
  return {
    hint:"Zaino pieno e nessuna cura necessaria. +1 Fortuna per 3 tappe.",
    desc:"Lo zaino è pieno. Tieni il francobollo portafortuna. +1 Fortuna per 3 tappe.",
    apply:q=>addFortune(q,1,3,"Francobollo")
  };
}

export function letterFor(p) {
  const letter=LETTERE[p.vecchioVisits||0];
  if(!letter)return null;
  return {...letter,choices:letter.choices.map(ch=>{
    if(ch.action==="vecchio_dono")return {...ch,hint:enclosure(p).hint};
    if(ch.action==="vecchio_ombra" && p.nails.filter(n=>n.state!=="morta").length<2)
      return {...ch,condition:false,disabledNote:"È l’ultima unghia viva. Scegli la luce."};
    return ch;
  })};
}

export function readLetter(p,action) {
  const letter=letterFor(p);
  const choice=letter?.choices.find(ch=>ch.action===action);
  if(!choice || choice.condition===false || action==="leave")return null;
  let desc=choice.hint, apply;
  switch(action) {
    case "vecchio_ascolta":
      desc="«Domani ti servirà.»\n+1 Fortuna per 3 tappe.";
      apply=q=>addFortune(q,1,3,"Busta rossa");break;
    case "vecchio_dono":
      ({desc,apply}=enclosure(p));break;
    case "vecchio_lore":
      desc="«Le unghie sono l’ultima cosa che resta di chi eravamo.»\nHai letto il retro. Nessuna cura.";
      apply=q=>q;break;
    case "vecchio_luce":
      desc="Le unghie vive danneggiate tornano Sane. +3 Fortuna per 5 tappe.";
      apply=q=>({...addFortune(q,3,5,"Busta rossa"),nails:healAliveNails(q.nails)});break;
    case "vecchio_ombra":
      desc=digitLabel(p.nails,p.nails.findIndex(n=>n.state!=="morta"))+" persa. Le altre unghie vive diventano Kawaii. +€200.";
      apply=q=>{
        const paid=stripNails(q,1);
        return {...paid,money:paid.money+200,nails:paid.nails.map(n=>n.state==="morta"?n:applyKawaii(n))};
      };break;
    default:return null;
  }
  const visit=(p.vecchioVisits||0)+1;
  return {visit,desc,title:visit===3?choice.label:letter.title,
    apply:q=>({...apply(q),vecchioVisits:visit})};
}
