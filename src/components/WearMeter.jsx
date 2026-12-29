import { useEffect, useRef, useState } from "react";
import { NAIL_INFO } from "../data/nails.js";
import { hasChirurgoImplant, duelArmor, scratchNail, getNailVisual } from "../utils/nail.js";
import { combatOnlyScratchBlock } from "../utils/grattatore.js";
import { FIXED_WEAR, remainingWear, ticketWear, wearLimit, isToe } from "../utils/wear.js";
import { NailIcon,nailLabel } from "./shell/NailArt.jsx";
import "./wear.css";

const SPECIAL = {
  doppioOnulla: "Il rosso fa perdere uno stato. Puoi riprendere dalla tacca gialla.",
  labirinto: "Il teschio danneggia l’unghia.",
  grattaCombina: "Le coppie non consumano l’unghia.",
  mappaTesor0: "La bomba danneggia l’unghia.",
};

export function forecast(nail, card, tool, mania, fast) {
  if (nail.state === "morta") return {note:"Unghia morta"};
  if (card && mania && tool) return {note:"L’attrezzo protegge dalle grattate. Resta il danno della GrattaMania."};
  if (SPECIAL[card?.id]) return {note:SPECIAL[card.id]};
  if (tool) return {note:card && combatOnlyScratchBlock(tool) ? "Posa l’attrezzo da duello." : "Grattatore in uso. Nessuna usura."};

  if (hasChirurgoImplant(nail)) return {note:card ? "Impianto · "+nail.implantUses+" "+(nail.implantUses===1?"biglietto":"biglietti") : "Corazza "+duelArmor(nail)+" · −1 tra "+remainingWear(nail,FIXED_WEAR)+" carte"};
  if(nail.smalto>0&&!nail.implant)return {note:"Smalto · "+nail.smalto+(nail.smalto===1?" grattata protetta":" grattate protette")};
  const threshold = card ? ticketWear(card.tier, fast, card.light) : FIXED_WEAR;
  const limit = wearLimit(nail, threshold);
  const left = remainingWear(nail, threshold);
  let next = nail;
  for (let i=0; i<left; i++) next = scratchNail(next, threshold);
  const target = next.state !== nail.state ? NAIL_INFO[next.state].label
    : next.cremaHP < nail.cremaHP ? `Crema ${nail.cremaHP} → ${next.cremaHP}`
    : next.smalto < nail.smalto ? `Smalto ${nail.smalto} → ${next.smalto}` : "Nessun danno";
  return {limit, left, target, transition:next.state!==nail.state?"→ "+target:target};
}

// Mostra il cambio effettivo anche se il gioco è già passato al dito successivo.
// Cambiare dito a mano non deve sembrare un danno.
function useWearNotice(nails, activeNail) {
  const previous = useRef({nails, activeNail});
  const [notice,setNotice] = useState("");
  useEffect(()=>{
    const {nails:before,activeNail:i} = previous.current;
    previous.current = {nails,activeNail};
    if (before[i] && nails[i] && before[i].state !== nails[i].state)
      setNotice(activeNail===i
        ? NAIL_INFO[before[i].state].label+" → "+NAIL_INFO[nails[i].state].label
        : "Dito "+(i+1)+" · "+NAIL_INFO[nails[i].state].label);
    else if(duelArmor(before[i])>duelArmor(nails[i]) && nails[i]?.implantUses===0 && nails[i]?.state!=="morta")
      setNotice("Impianto rotto");
    else if (activeNail!==i || before[i]?.scratchCount!==nails[i]?.scratchCount) setNotice("");
  },[nails, activeNail]);
  useEffect(()=>{
    if (!notice) return;
    const id=setTimeout(()=>setNotice(""),1250);
    return ()=>clearTimeout(id);
  },[notice]);
  return notice;
}

export function WearMeter({nails, activeNail, card, tool, mania, fast, mode}) {
  const nail=nails[activeNail];
  const notice=useWearNotice(nails,activeNail);
  if (!nail) return null;
  const {limit,left,transition,note}=import.meta.env.VITE_GOD
    ? {note:mode==="combat"?"Unghie invincibili · Danni ×3":"Unghie invincibili · Oro ×8"}
    : forecast(nail,card,tool,mania,fast);
  const unit=mode==="combat" ? ["carta","carte"] : ["grattata","grattate"];
  const warning=left===1;
  const heading = import.meta.env.VITE_GOD ? <small className="wear-label">GOD MODE</small> : <small className={notice ? "wear-label wear-notice" : "wear-label"}>{notice || (isToe(nail) ? "ALLUCE · RINFORZATO" : "USURA · DITO "+(activeNail+1))}</small>;
  return <section className={"wear"+(card?"":" compact")+(warning?" last":"")} aria-label="Usura dell’unghia" role="status" aria-atomic="true">
    {card && <div className="wear-finger">
      <NailIcon nail={nail} size={46}/>
      <div>{heading}<span style={{color:nail.state==="unghiaNera"?"#c5c6e4":getNailVisual(nail).color}}>{nailLabel(nail)}</span></div>
    </div>}
    {!card && heading}
    {note ? <div className="wear-note">{note}</div> : <>
      <div className="wear-count">
        <span>{warning ? "Alla prossima "+unit[0] : "Tra "+left+" "+unit[1]}</span>
        <span aria-hidden="true">{left}/{limit}</span>
      </div>
      <div className="wear-track" aria-hidden="true">
        {Array.from({length:limit},(_,i)=><i key={i} className={i<left?"full":""}/>)}
      </div>
      <div className="wear-target">{transition}</div>
    </>}
  </section>;
}
