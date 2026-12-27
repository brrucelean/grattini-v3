import {goldTier} from "../../utils/gold.js";
import {Asset} from "../Asset.jsx";
import {Centone} from "../inventory/Centone.jsx";
import {receiptTier,printKind} from "../../utils/register.js";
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
const badge=b=>b.rate===1.1?"+10%":b.rate?"×"+String(roundMoney(b.rate)).replace(".",","):delta(b);
const markFor={gold:"hud-soldi",cat:"item-manekiNeko",seal:"hud-grattamania",serial:"hud-grattino"};
const effectImage=(beat,tool)=>beat.label===tool?.name&&tool.id?"item-"+tool.id:
  markFor[printKind(beat)]||({"Clip Virale":"item-clipVirale","Unghia d’oro":"item-oro","Unghia sacra":"item-sacra"})[beat.label]||"hud-grattino";

// Le ultime tre righe scorrono sotto la testina. La copia completa resta consultabile.
function PrintRun({beats,tool,index}){
  const first=Math.max(0,index-2);
  return <div className="print-run" aria-hidden="true">
    <div className="print-head">PREMIO BASE <b>{money(beats[0].from)}</b><span>{index+1} / {beats.length}</span></div>
    {beats.slice(first,index+1).map((b,j)=>{
      const active=first+j===index,kind=printKind(b);
      return <div className="print-row" key={first+j} data-kind={kind} data-active={active}>
        <Asset id={effectImage(b,tool)} size="1.45em" pixel={false}/>
        <span>{b.label}</span><b>{badge(b)}</b><strong>{money(b.to)}</strong>
        {kind==="gold"&&<i>{[0,1,2].map(n=><em key={n} style={{"--n":n}}>★</em>)}</i>}
      </div>
    })}
  </div>
}

function CashBurst({level,amount}){
  const notes=Math.min(Math.floor(amount/100),level===5?8:5);
  return <div className="till-burst" aria-hidden="true">
    {Array.from({length:notes+level*2},(_,i)=>{
      const paper=i<notes,side=i%2?1:-1;
      return <div key={i} data-note={paper} style={{
        "--x":side*(14+(i*17)%30)+"cqw","--rise":(13+(i*7)%17)+"cqw",
        "--spin":side*(paper?18+i*5:175+i*20)+"deg","--lag":(i*59%220)+"ms"
      }}>{paper?<Centone/>:<Asset id="hud-soldi" pixel={false} size="100%"/>}</div>
    })}
  </div>
}

// I tempi dipendono solo dai passaggi che cambiano davvero il premio.
// Il pulsante di incasso resta attivo dal primo fotogramma.
export function WinPanel({amountLabel,cost=0,chain=0,detail,onOk,okLabel,aside=null,cancelled=false,beats=[],tool}){
  const calm=useReducedMotion();
  const amount=Number(amountLabel.replace("€","").replace(",","."));
  const {level,title}=receiptTier(amount,cost,cancelled);
  const big=level>=3;
  const [quick,setQuick]=useState(()=>{
    try{return !import.meta.env.VITE_GOD && localStorage.getItem("grattini.fastReceipt")==="1"}catch{return false}
  });
  const [instant]=useState(quick);
  const toggleQuick=()=>{
    try{if(!import.meta.env.VITE_GOD)localStorage.setItem("grattini.fastReceipt",quick?"0":"1")}catch{/* file locale senza storage */}
    setQuick(!quick);
  };
  const [burst,setBurst]=useState(false);
  const [skip,fast]=useState(false),[open,expand]=useState(false);
  const [frame,setFrame]=useState({index:-1,value:0,done:false});
  const base=beats[0]?.from??amount;
  const gold=beats.find(b=>b.label==="Oro");
  const sequence=JSON.stringify(beats);
  useEffect(()=>{
    const list=JSON.parse(sequence);
    const timers=[];
    const cue=(fn,ms)=>timers.push(setTimeout(fn,ms));
    const finish=()=>{
      setFrame({index:list.length,value:amount,done:true});
      if(level>=2&&!calm&&!skip&&!instant&&!cancelled){
        setBurst(true);
        cue(()=>setBurst(false),1550);
      }
      if(cancelled)AudioEngine.lose();
      else if(!level||instant||skip||calm)AudioEngine.reveal();
      else if(big){AudioEngine.win();Haptics.win()}
      else AudioEngine.cash();
    };
    if(calm||instant||skip||cancelled)cue(finish,0);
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
      const interval=Math.min(600,Math.round(2900/Math.max(1,list.length)));
      list.forEach((b,index)=>{
        cue(()=>{
          setFrame({index,value:b.from,done:false});
          AudioEngine.registerStep(index,b.to>b.from,printKind(b));
        },t);
        countTo(b.from,b.to,index,interval*.61);
        t+=interval;
      });
      cue(finish,t);
    }
    return ()=>timers.forEach(clearTimeout);
  },[amount,base,big,calm,cancelled,chain,level,sequence,skip,instant]);

  const done=frame.done||calm||skip||instant||cancelled;
  const step=done?null:beats[frame.index];
  const shown=done?amount:frame.value;
  const note=detail?.includes("Grazie alla Fortuna")?"Grazie alla Fortuna":detail;
  const summary=beats.length===1 && beats[0].rate && roundMoney(base*beats[0].rate)===amount
    ? beats[0].label+" · "+money(base)+" "+badge(beats[0])+" = "+money(amount)
    : beats.length?"Base "+money(base)+" · "+beats.length+(beats.length===1?" effetto":" effetti"):"Premio del biglietto";
  const label=done?(note||summary):step?.label||"Premio base";
  return <section className={"st-result pay-box"+(big?" is-major":"")+(cancelled?" is-lost":"")} data-done={done} data-level={level} data-quiet={calm||instant||skip}>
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
        {done&&!cancelled&&beats.length>0&&<button type="button" className="pay-info" aria-expanded={open} onClick={()=>{setBurst(false);expand(x=>!x)}}>{open?"Chiudi":"Vedi calcolo"} {open?"▼":"▲"}</button>}
        {done&&!beats.length&&!cancelled&&aside&&<span>{aside}</span>}
      </div>
      {!calm&&!cancelled&&<div className="pay-speed">
        {!done?<button type="button" className="pay-skip" onClick={()=>fast(true)} aria-label="Mostra subito il totale">Salta ▸▸</button>:
        <button type="button" className="pay-skip" aria-pressed={quick} aria-label="Incasso rapido per i prossimi biglietti" onClick={toggleQuick}>{quick?"Rapido · Sì":"Rapido · No"}</button>}
      </div>}
    </div>
    <KBtn onClick={onOk} aria-label={okLabel+" "+money(amount)}>{okLabel}</KBtn>
    {step&&<PrintRun beats={beats} index={frame.index} tool={tool}/>}
    {burst&&done&&!calm&&!skip&&!instant&&!open&&<CashBurst level={level} amount={amount}/>}
    {done&&open&&<div className="pay-slip k-sheet">
      <header>SCONTRINO <small>{beats.length} {beats.length===1?"effetto":"effetti"}</small></header>
      {detail&&<strong>{detail}</strong>}
      {gold&&<strong className="pay-gold">Oro · {goldTier(gold.rate)} · 3 timbri</strong>}
      <div>Premio base <b>{money(base)}</b></div>
      {beats.map((b,i)=><div key={i} data-down={b.to<b.from}>
        <Asset id={effectImage(b,tool)} size={24} pixel={false}/><span>{b.label} {b.rate?badge(b):""}</span><em>{delta(b)}</em><b>{money(b.to)}</b>
      </div>)}
      <div>Totale <b>{money(amount)}</b></div>
    </div>}
    {done&&beats.length>0&&aside&&<small className="pay-aside">{aside}</small>}
  </section>;
}
