import { useState, useEffect } from "react";
import { KBtn } from "../kit/Kit.jsx";
import { AudioEngine } from "../../audio.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { Haptics } from "../../utils/haptics.js";
import { fmtMoney, roundMoney } from "../../utils/money.js";
import "./table.css";
import "./payout.css";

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

const money=n=>"€"+fmtMoney(n);
const delta=b=>(b.to<b.from?"−":"+")+money(Math.abs(b.to-b.from));
const badge=b=>b.rate?"×"+String(roundMoney(b.rate)).replace(".",","):delta(b);
const lamps=Array.from({length:18},(_,i)=><i key={i} style={{"--n":i}}/>);

// I tempi dipendono solo dai passaggi che cambiano davvero il premio.
// Il pulsante di incasso resta attivo dal primo fotogramma.
export function WinPanel({amountLabel,cost=0,chain=0,detail,onOk,okLabel,aside=null,cancelled=false,beats=[]}){
  const calm=useReducedMotion();
  const amount=Number(amountLabel.replace("€","").replace(",","."));
  const refund=!cancelled&&amount===cost;
  const big=!cancelled&&amount>=Math.max(20,cost*4);
  const title=cancelled?"Annullato":refund?"Rimborso":big?"Colpo grosso":"Hai vinto";
  const [skip,fast]=useState(false),[open,expand]=useState(false);
  const [frame,setFrame]=useState({index:-1,value:0,done:false});
  const base=beats[0]?.from??amount;
  const sequence=JSON.stringify(beats);
  useEffect(()=>{
    const list=JSON.parse(sequence);
    const timers=[];
    const cue=(fn,ms)=>timers.push(setTimeout(fn,ms));
    const finish=()=>{
      setFrame({index:list.length,value:amount,done:true});
      if(cancelled)AudioEngine.lose();
      else if(refund)AudioEngine.reveal();
      else if(big){AudioEngine.win();Haptics.win()}
      else AudioEngine.cash();
    };
    if(calm||skip||cancelled)cue(finish,0);
    else{
      const count=Math.min(7,chain);
      for(let i=0;i<count;i++)cue(()=>AudioEngine.paperNote(i),i*85);
      let t=count*85+38;
      function countTo(from,to,index,duration){
        const ticks=Math.min(10,Math.max(1,Math.ceil(Math.abs(to-from))));
        for(let i=1;i<=ticks;i++){
          const round=Number.isInteger(from)&&Number.isInteger(to)?Math.round:roundMoney;
          const value=i===ticks?to:round(from+(to-from)*(1-(1-i/ticks)**2));
          cue(()=>setFrame({index,value,done:false}),t+duration*i/ticks);
        }
      }
      countTo(0,base,-1,list.length?172:245);
      t+=list.length?285:280;
      const interval=Math.min(537,Math.round(2750/Math.max(1,list.length)));
      list.forEach((b,index)=>{
        cue(()=>{
          setFrame({index,value:b.from,done:false});
          AudioEngine.registerStep(index,b.to>b.from);
        },t);
        countTo(b.from,b.to,index,interval*.61);
        t+=interval;
      });
      cue(finish,t);
    }
    return ()=>timers.forEach(clearTimeout);
  },[amount,base,big,calm,cancelled,chain,refund,sequence,skip]);

  const done=frame.done||calm||skip||cancelled;
  const step=done?null:beats[frame.index];
  const shown=done?amount:frame.value;
  const note=detail?.includes("Grazie alla Fortuna")?"Grazie alla Fortuna":detail;
  const summary=beats.length?"Base "+money(base)+" · "+beats.length+(beats.length===1?" effetto":" effetti"):"Premio del biglietto";
  const label=done?(note||summary):step?.label||"Premio base";
  return <section className={"st-result pay-box"+(big?" is-major":"")+(cancelled?" is-lost":"")} data-done={done}>
    <div className="pay-dial" role="status" aria-label={title+" "+money(amount)}>
      <small>{done?title:"In cassa"}</small>
      <div aria-hidden className="pay-sum" key={done?"total":frame.index} data-long={shown>=10000}>{shown||done?money(shown):"···"}</div>
    </div>
    <div className="pay-body">
      {step&&<b key={frame.index} className="pay-badge" data-down={step.to<step.from}>{delta(step)}</b>}
      <div className="pay-caption">
        <strong>{label}</strong>
        {step&&<span>{money(step.from)} → {money(step.to)}</span>}
        {!done&&!step&&<span>{money(base)}</span>}
        {done&&!cancelled&&beats.length>0&&<button type="button" className="pay-info" aria-expanded={open} onClick={()=>expand(x=>!x)}>{open?"Chiudi":"Vedi calcolo"} {open?"▼":"▲"}</button>}
        {done&&!beats.length&&!cancelled&&aside&&<span>{aside}</span>}
      </div>
      {!done&&beats.length>0&&<button type="button" className="pay-skip" onClick={()=>fast(true)} aria-label="Mostra subito il totale">▶▶</button>}
    </div>
    <KBtn onClick={onOk} aria-label={okLabel+" "+money(amount)}>{okLabel}</KBtn>
    {step&&step.to>step.from&&<div className="pay-flash" key={frame.index} aria-hidden>
      <div>{badge(step)}<small>{step.label}</small></div>
    </div>}
    {big&&done&&!calm&&<div aria-hidden className="pay-confetti">{lamps}</div>}
    {done&&open&&<div className="pay-slip k-sheet">
      {detail&&<strong>{detail}</strong>}
      <div>Premio base <b>{money(base)}</b></div>
      {beats.map((b,i)=><div key={i} data-down={b.to<b.from}>
        <span>{b.label} {b.rate?badge(b):""}</span><em>{delta(b)}</em><b>{money(b.to)}</b>
      </div>)}
      <div>Totale <b>{money(amount)}</b></div>
    </div>}
    {done&&beats.length>0&&aside&&<small className="pay-aside">{aside}</small>}
  </section>;
}
