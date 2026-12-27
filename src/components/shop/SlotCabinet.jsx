import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { AudioEngine } from "../../audio.js";
import { fmtMoney } from "../../utils/money.js";
import { VolumeControl } from "../shell/VolumeControl.jsx";
import { ReelMark } from "./ShopService.jsx";
import { prizes, latch, reelStrip } from "./slotMath.js";
import "./cabinet.css";

const results={small:"Coppia · rimborso",jackpot:"Tris",superjackpot:"Tre sette!",lose:"Nessuna vincita"};

// Il pomello e l'asta sono un solo pezzo. Il bordo basso resta dietro
// al mozzo durante tutta la corsa, anche durante il ritorno a molla.
function Lever({ locked, spin, onPull, onShort }) {
  const grip=useRef(null);
  const [pose,setPose]=useState(0);
  const [held,setHeld]=useState(false);
  const timer=useRef();
  const back=()=>{
    clearTimeout(timer.current);
    grip.current=null;
    setHeld(false);
    setPose(0);
    onPull(0);
  };
  useEffect(()=>{
    const cancel=()=>{if(grip.current)back();};
    window.addEventListener("blur",cancel);
    window.addEventListener("resize",cancel);
    return ()=>{window.removeEventListener("blur",cancel);window.removeEventListener("resize",cancel);clearTimeout(timer.current);};
  },[]);
  const pull = value => {
    const g=grip.current;
    if(!g || locked)return;
    const t=Math.max(0,Math.min(1,value));
    if(Math.floor(t*8)>Math.floor(g.value*8)) AudioEngine.slotTick(Math.round(t*10));
    g.value=t;
    if(t<latch){
      setPose(t);
      onPull(t);
      return;
    }
    grip.current=null;
    setPose(1);
    setHeld(false);
    onPull(0);
    spin();
    timer.current=setTimeout(back,135);
  };
  const cancelPull=()=>{
    if(!grip.current) return;
    back();
    onShort(true);
  };
  const begin = e=>{
    if(locked || grip.current || pose!==0 || !e.isPrimary || e.button!==0) return;
    e.preventDefault();
    const el=e.currentTarget;
    const travel=el.closest(".cab-lever").querySelector(".cab-travel").getBoundingClientRect().height;
    if(!travel)return;
    el.setPointerCapture(e.pointerId);
    el.focus({preventScroll:true});
    grip.current={id:e.pointerId, y:e.clientY, travel, value:0};
    onShort(false); setHeld(true); AudioEngine.itemTap();
  };
  const move=e=>{
    const g=grip.current;
    if(g && g.id===e.pointerId) pull((e.clientY-g.y)/g.travel);
  };
  const release=e=>{if(grip.current?.id===e.pointerId){move(e);cancelPull();}};
  const cancelPointer=e=>{if(grip.current?.id===e.pointerId)cancelPull();};
  const key=e=>{
    if(!["Space","Enter","ArrowDown"].includes(e.code))return;
    e.preventDefault();
    if(locked || grip.current || e.repeat || pose!==0)return;
    grip.current={id:"key",code:e.code,start:performance.now(),value:0};
    onShort(false);setHeld(true);AudioEngine.itemTap();
    const progress=()=>{
      if(grip.current?.id!=="key")return;
      pull((performance.now()-grip.current.start)/560);
      if(grip.current) timer.current=setTimeout(progress,16);
    };
    progress();
  };
  const keyUp=e=>{if(grip.current?.id==="key" && grip.current.code===e.code)cancelPull();};
  return <div className={"cab-lever"+(held || pose===1?" held":"")+(locked?" locked":"")} style={{"--pull":pose,"--latch":latch}}>
    <div className="cab-travel" aria-hidden="true"><i/></div>
    <i className="cab-chevron" aria-hidden="true"/>
    <div className="cab-axle"/>
    <div className="cab-arm">
      <div className="cab-rod"/>
      <button className="cab-ball" draggable={false} type="button" aria-label="Leva della slot. Trascina verso il basso o tieni premuta la barra spaziatrice."
        data-audio="none" disabled={locked} onPointerDown={begin} onPointerMove={move}
        onPointerUp={release} onPointerCancel={cancelPointer} onLostPointerCapture={cancelPointer}
        onKeyDown={key} onKeyUp={keyUp} onBlur={()=>{if(grip.current?.id==="key")cancelPull();}}/>
    </div>
    <div className="cab-hub"/>
  </div>;
}

function Drum({ i, slot }) {
  const {turn,reels,result}=slot;
  const to=turn?.to[i] || reels[i];
  const strip=reelStrip(reels[i],to,i,!!turn && !turn.reduced);
  const win=result?.prize>0 && reels.filter(r=>r===to).length>1;
  return <div className={"cab-drum"+(win?" matched":"")}>
    <div key={turn?"rolling":"rest"} className={"cab-strip"+(turn?" moving":"")+(turn?.reduced?" still":"")}
      style={{"--time":(turn?.times[i] || 0)+"ms","--start":-(strip.length-2)*144+"px"}}>
      {strip.map((sym,k)=><span key={k}><ReelMark symbol={sym}/></span>)}
    </div>
    <div className="cab-line"/>
  </div>;
}

export function SlotCabinet({slot,money,sealed,close}) {
  const {turn,result,onSpin,canPay,cost}=slot;
  const [pressure,setPressure]=useState(0);
  const [short,setShort]=useState(false);
  const host=useRef(null);
  const prior=useRef(document.activeElement);
  const locked=!!turn || !canPay;
  useLayoutEffect(()=>{
    (host.current.querySelector(".cab-ball:enabled") || host.current.querySelector(".cab-back")).focus({preventScroll:true});
    return ()=>prior.current?.focus({preventScroll:true});
  },[]);
  useEffect(()=>{
    const key=e=>{
      if(e.key==="Escape" && !turn){e.preventDefault();close();return;}
      const ball=host.current.querySelector(".cab-ball");
      if(e.code==="Space" && !e.repeat && !locked && (e.target===document.body || !host.current.contains(e.target))){
        e.preventDefault();
        ball.focus({preventScroll:true});
        ball.dispatchEvent(new KeyboardEvent("keydown",{code:"Space",key:" ",bubbles:true,cancelable:true}));
      }
      if(e.key==="Tab"){
        const controls=[...host.current.querySelectorAll("button:enabled,input")];
        if(!controls.length)return;
        const index=controls.indexOf(document.activeElement);
        e.preventDefault();
        controls[index<0?0:(index+(e.shiftKey?-1:1)+controls.length)%controls.length].focus({preventScroll:true});
      }
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[close,turn,locked]);
  const won=result?.prize>0;
  let status = "Vincita", display = "€0";
  if (turn) { status="Giro in corso"; display="• • •"; }
  else if (pressure) { status="Tira ancora"; display=Math.min(100,Math.round(pressure/latch*100))+"%"; }
  else if (!canPay && !result) { status="Credito insufficiente"; display="Manca €"+fmtMoney(cost-money); }
  else if (short) { status="Giro annullato"; }
  else if (result) { status=results[result.type]; if(won) display="+€"+fmtMoney(result.prize); }
  return <section ref={host} role="dialog" aria-modal="true" aria-label="Slot Triplo 7" className={"cab"+(turn?" rolling":"")+(won?" won":"")}>
    <div className="cab-bar">
      <button className="k-btn is-dark is-small cab-back" disabled={!!turn} onClick={close}>◀ Al banco</button>
      <span>TABACCHI CLANDESTINI &nbsp; / &nbsp; TRIPLO SETTE</span>
      <VolumeControl/>
    </div>
    <div className="cab-floor">
      <article className="cab-unit">
        <Lever onShort={setShort} locked={locked} spin={onSpin} onPull={setPressure}/>
        <div className="cab-frame">
          <div className="cab-marquee">
            <div className="cab-bulbs" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{"--n":i}}/>)}</div>
            <div className="cab-logo"><span>★</span><strong>TRIPLO <em>7</em></strong><span>★</span></div>
          </div>
          <div className="cab-awards">
            {[["small","Coppia"],["jackpot","Tris"],["superjackpot","777"]].map(([id,label])=>
              <span className={id===result?.type?"lit":""} key={id}>{label} <b>€{fmtMoney(prizes[id])}</b></span>)}
          </div>
          <div className="cab-window" aria-hidden="true">
            {[0,1,2].map(i=><Drum key={i} i={i} slot={slot}/>)}
          </div>
          <div className="cab-dashboard">
            <div><small>{sealed?"Disponibili":"Saldo"}</small><b>€{fmtMoney(money)}</b></div>
            <div className="cab-status" aria-live="polite">
              <small>{status}</small>
              <strong>{display}</strong>
            </div>
            <div><small>Giro</small><b>€{cost}</b></div>
          </div>
        </div>
        <div className="cab-base"/>
      </article>
    </div>
    <div className="cab-help">{turn ? "Guarda la fila centrale" : !canPay && sealed ? "Busta sigillata · Torna al banco per aprirla" : !canPay ? "Credito insufficiente · Per giocare serve €"+cost+" · Torna al banco" :
      short ? "Nessun addebito · Tira il pomello fino alla tacca gialla" :
      <>Trascina la leva fino allo scatto <span>oppure tieni premuto</span> <kbd>Spazio</kbd></>}</div>
  </section>;
}
