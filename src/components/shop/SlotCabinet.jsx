import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { AudioEngine } from "../../audio.js";
import { fmtMoney } from "../../utils/money.js";
import { VolumeControl } from "../shell/VolumeControl.jsx";
import { ReelMark } from "./ShopService.jsx";
import { prizes, latch, reelStrip } from "./slotMath.js";
import "./cabinet.css";

const results={small:"Coppia",jackpot:"Tris",superjackpot:"Tre sette!",lose:"Nessuna vincita"};

function Lever({ locked, spin, onPull }) {
  const grip=useRef(null);
  const [pose,setPose]=useState(0);
  const [held,setHeld]=useState(false);
  const [miss,setMiss]=useState(false);
  const timer=useRef();
  const back=()=>{
    grip.current=null;
    setHeld(false);
    setPose(0);
    onPull(0);
    clearTimeout(timer.current);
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
    setPose(t);
    onPull(t);
    if(t>=latch){
      grip.current=null;
      setPose(1); setHeld(false); onPull(0);
      spin();
      timer.current=setTimeout(back,125);
    }
  };
  const cancelPull=()=>{
    if(!grip.current) return;
    back(); setMiss(true);
    timer.current=setTimeout(()=>setMiss(false),850);
  };
  const begin = e=>{
    if(locked || grip.current || pose!==0 || !e.isPrimary || e.button!==0) return;
    clearTimeout(timer.current); setMiss(false);
    const el=e.currentTarget;
    el.setPointerCapture(e.pointerId);
    grip.current={id:e.pointerId, y:e.clientY, travel:el.parentNode.getBoundingClientRect().height*.69, value:0};
    setHeld(true); AudioEngine.itemTap();
  };
  const move=e=>{
    const g=grip.current;
    if(g && g.id===e.pointerId) pull((e.clientY-g.y)/g.travel);
  };
  const release=e=>{if(grip.current?.id===e.pointerId){move(e);cancelPull();}};
  const key=e=>{
    if(!["Space","Enter","ArrowDown"].includes(e.code))return;
    e.preventDefault();
    if(locked || grip.current || e.repeat || pose!==0)return;
    clearTimeout(timer.current); setMiss(false);
    grip.current={id:"key",start:performance.now(),value:0};
    setHeld(true);
    const progress=()=>{
      if(grip.current?.id!=="key")return;
      pull((performance.now()-grip.current.start)/560);
      if(grip.current) timer.current=setTimeout(progress,16);
    };
    progress();
  };
  const keyUp=e=>{if(grip.current?.id==="key" && ["Space","Enter","ArrowDown"].includes(e.code))cancelPull();};
  const reach=1-Math.pow(2*pose-1,2);
  return <div className={"cab-lever"+(held?" held":"")+(miss?" missed":"")} style={{
    "--fall":pose*69+"%","--reach":reach*16+"px","--size":1+reach*.16,
    "--shaft":Math.abs(228-282*pose)+"px","--tilt":pose>.81?"180deg":"0deg"
  }}>
    <div className="cab-guide"><i/></div>
    <i className="cab-chevron" aria-hidden="true"/>
    <div className="cab-axle"/><div className="cab-rod"/><div className="cab-hub"/>
    <button className="cab-ball" draggable={false} type="button" aria-label="Leva della slot. Trascina verso il basso o tieni premuta la barra spaziatrice."
      data-audio="none" disabled={locked} onPointerDown={begin} onPointerMove={move}
      onPointerUp={release} onPointerCancel={cancelPull} onLostPointerCapture={cancelPull}
      onKeyDown={key} onKeyUp={keyUp} onBlur={()=>{if(grip.current?.id==="key")cancelPull();}}>
      <span/>
    </button>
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

export function SlotCabinet({slot,money,close}) {
  const {turn,result,onSpin,canPay,cost}=slot;
  const [pressure,setPressure]=useState(0);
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
  return <section ref={host} role="dialog" aria-modal="true" aria-label="Slot Triplo 7" className={"cab"+(turn?" rolling":"")+(won?" won":"")}>
    <div className="cab-bar">
      <button className="k-btn is-dark is-small cab-back" disabled={!!turn} onClick={close}>◀ Al banco</button>
      <span>TABACCHI CLANDESTINI &nbsp; / &nbsp; SERIE ’97</span>
      <VolumeControl/>
    </div>
    <div className="cab-floor">
      <article className="cab-unit">
        <Lever locked={locked} spin={onSpin} onPull={setPressure}/>
        <div className="cab-frame">
          <div className="cab-marquee">
            <div className="cab-bulbs" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{"--n":i}}/>)}</div>
            <div className="cab-logo"><span>★</span><strong>TRIPLO <em>7</em></strong><span>★</span></div>
          </div>
          <div className="cab-awards">
            {[["small","Coppia"],["jackpot","Tris"],["superjackpot","777"]].map(([id,label])=>
              <span className={id===result?.type?"lit":""} key={id}>{label} <b>€{prizes[id]}</b></span>)}
          </div>
          <div className="cab-window" aria-hidden="true">
            {[0,1,2].map(i=><Drum key={i} i={i} slot={slot}/>)}
          </div>
          <div className="cab-dashboard">
            <div><small>Saldo</small><b>€{fmtMoney(money)}</b></div>
            <div className="cab-status" aria-live="polite">
              <small>{turn?"Giro in corso":pressure?"Tira ancora":result?results[result.type]:"Vincita"}</small>
              <strong>{turn?"• • •":pressure?Math.min(100,Math.round(pressure/latch*100))+"%":result?(won?"+€"+result.prize:"€0"):"€0"}</strong>
            </div>
            <div><small>Giro</small><b>€{cost}</b></div>
          </div>
        </div>
        <div className="cab-base"/>
      </article>
    </div>
    <div className="cab-help">{turn ? "Guarda la fila centrale" : !canPay ? "Servono €"+cost+" per giocare" :
      <>Trascina la leva fino allo scatto <span>oppure tieni premuto</span> <kbd>Spazio</kbd></>}</div>
  </section>;
}
