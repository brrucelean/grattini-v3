import {useEffect,useRef,useState} from "react";
import {ScratchCell} from "../ScratchCell.jsx";
import {AudioEngine} from "../../audio.js";
import {bancoPayout,printBanco13} from "../../utils/banco13.js";
import {useReducedMotion} from "../../hooks/useReducedMotion.js";
import "./banco13.css";

export function Banco13({card,tool,wear,closed,blocked,warn,settle}) {
  const [ticket]=useState(()=>card.table13 || printBanco13(card.isWinner));
  const {credit,numbers,draw}=ticket;
  const [phase,set]=useState("start"),[pick,choose]=useState(null),[all,increase]=useState(false);
  const once=useRef(false),timer=useRef(null),latest=useRef(settle),calm=useReducedMotion();
  latest.current=settle;
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const bet=all?credit:credit/2;
  const open=phase!=="start",ready=phase==="bet"&&!closed,spun=phase==="spin"||phase==="done";
  const reveal=i=>{
    if(closed||blocked||once.current)return;
    if(!i && !open){wear();set("bet");return}
    if(i!==1||!ready||pick==null)return;
    once.current=true;
    wear();set("spin");AudioEngine.clink(.9);
    timer.current=setTimeout(()=>{
      const total=bancoPayout(ticket,pick,bet);
      set("done");latest.current(total,draw===pick?"Numero centrato ×4":total?"Metà salvata":"È uscito il "+draw+". Hai perso tutta la puntata.");
    },calm?100:1040);
  };
  const silver=i=><ScratchCell key={i} idx={i} cell={{scratched:false}} onScratch={reveal}
    finished={closed} blocked={blocked} onBlockedAttempt={warn} toolId={tool?.id} fill printSkin/>;
  const message=!open?"Gratta il credito":phase==="bank"?"Credito incassato":phase==="spin"?"Rien ne va plus":phase==="done"?"È uscito il "+draw:
    pick==null?"Incassa o scegli un numero":"Gratta il centro della ruota";
  return <div className="casino97" data-phase={phase}>
    <section><header>01 · CREDITO</header>
      <div className="bank-credit">{open?<strong className="k-pop">€{credit}</strong>:silver(0)}</div>
      <button className="bank-take" type="button" disabled={!ready} onClick={()=>{
        if(once.current)return;once.current=true;set("bank");settle(bancoPayout(ticket,null,0),"Credito");
      }}>INCASSA</button>
    </section>
    <section><header>02 · PUNTATA</header>
      <div className="numbers97">{numbers.map(n=><button type="button" key={n} disabled={!ready} aria-pressed={pick===n}
        onClick={()=>{choose(n);AudioEngine.clink(.66)}}>{n}</button>)}</div>
      <div className="stake97">{[false,true].map(full=><button type="button" key={String(full)} disabled={!ready}
        aria-pressed={all===full} onClick={()=>{increase(full);AudioEngine.clink(.38)}}>
        {full?"TUTTO":"METÀ"} {open?"€"+(full?credit:credit/2):""}</button>)}</div>
    </section>
    <section><header>03 · RUOTA</header>
      <div className="wheel97">
        <div className="wheel-face" style={{transform:spun?`rotate(${1080-numbers.indexOf(draw)*90}deg)`:"rotate(0deg)"}}>
          {numbers.map((n,i)=><b key={n} style={{transform:`rotate(${i*90}deg)`}}>{n}</b>)}
        </div>
        <div className="wheel-cap">{spun?<b>{phase==="done"?draw:"·"}</b>:pick!==null?silver(1):"×4"}</div>
      </div>
    </section>
    <footer role="status">{message}<span>{ready&&pick!==null?"Esatto €"+(credit+bet*3)+" · Altro €"+(credit-bet):"1 SU 4"}</span></footer>
  </div>;
}
