import { useState, useEffect } from "react";
import { KBtn } from "../kit/Kit.jsx";
import { AudioEngine } from "../../audio.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { Haptics } from "../../utils/haptics.js";
import { fmtMoney, roundMoney } from "../../utils/money.js";
import "./table.css";

// La ricevuta sostituisce i comandi sotto il biglietto. I simboli restano leggibili.
export function NoWinPanel({ extra,reason, onOk, okLabel = "Avanti" }) {
  useEffect(()=>{
    if(extra?.refund) AudioEngine.cash();
  },[extra?.refund]);
  return (
    <div role="status" className={"k-paper st-result "+(extra?.refund?"is-saved":"is-lost")}>
      <div>
        <div className="amount">{extra?.refund?extra.lines[0]:"Non hai vinto"}</div>
        {!!extra?.lines?.length && <div className="st-acts">{extra.lines.slice(extra.refund?1:0).join(" · ")}</div>}
        <div className="why" style={{ marginTop: 6 }}>{reason}</div>
      </div>
      <KBtn onClick={onOk}>{okLabel}</KBtn>
    </div>
  );
}

export function WinPanel({ amountLabel, cost=0, chain=0, detail, onOk, okLabel, aside=null, cancelled=false }) {
  const calm = useReducedMotion();
  const amount = Number(amountLabel.replace("€",""));
  const refund = !cancelled && amount===cost;
  const big = !cancelled && amount>=Math.max(20,cost*4);
  const title = cancelled ? "Annullato" : refund ? "Rimborso" : big ? "Colpo grosso" : "Hai vinto";
  const [shown,setShown] = useState(calm ? amount : 0);
  const lead = Math.min(7,chain)*85;
  useEffect(()=>{
    const timers=[];
    const cue=(fn,ms)=>timers.push(setTimeout(fn,ms));
    if (cancelled) {
      cue(()=>AudioEngine.lose(),0);
    } else {
      for(let i=0;i<Math.min(chain,7);i++) cue(()=>AudioEngine.paperNote(i),i*85);
      cue(()=>{
        if (big) {AudioEngine.win();Haptics.win();}
        else if (refund) AudioEngine.reveal();
        else AudioEngine.cash();
      },lead+45);
    }
    const n=calm || !amount ? 1 : Math.min(Math.ceil(amount),big?13:7);
    for(let i=1;i<=n;i++) cue(()=>setShown(i===n ? amount : (Number.isInteger(amount) ? Math.round : roundMoney)(amount*(1-(1-i/n)**2))),calm?0:lead+44*i);
    return ()=>timers.forEach(clearTimeout);
  },[amount,big,cancelled,chain,lead,refund,calm]);
  const parts = detail?.split(" · ") || [];
  return (
    <div className={`k-paper st-result st-check ${cancelled ? "is-lost" : "is-won"}${big ? " is-major" : ""}`}
      style={{"--lead":lead+"ms"}}>
      <div role="status" aria-label={title+" "+amountLabel} className="st-digits">
        <small>{title}</small>
        <div className="amount" aria-hidden>{!calm&&amount>0&&!shown?"···":"€"+fmtMoney(calm ? amount : shown)}</div>
      </div>
      <div className="why">{parts.map((line,i)=><span key={i} className={line.startsWith("Grazie alla Fortuna")?"st-luck":line.startsWith("Controfirma")?"st-signature":""} style={{"--beat":i}}>{line}</span>)}</div>
      <div style={{ display:"grid", gap:6, justifyItems:"center" }}>
        <KBtn aria-label={okLabel+" "+amountLabel} onClick={onOk}>{okLabel==="Ritira"?"Ritira €"+fmtMoney(amount):okLabel}</KBtn>
        {aside && <span style={{ fontSize:16 }}>{aside}</span>}
      </div>
    </div>
  );
}
