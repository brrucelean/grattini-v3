import {useEffect,useRef,useState} from "react";
import {AudioEngine,ParticleSystem} from "../../audio.js";
import {beginLane,traceLane,START,FINISH,EDGE} from "../../utils/steadyHand.js";
import "./steadyHand.css";

export function SteadyHand({won,closed=false,paused=false,blocked=false,warn,onHit,onFinish,onStart}) {
  const state=useRef(beginLane());
  const pointer=useRef(null);
  const keys=useRef(null);
  const latest=useRef(null);
  const [view,setView]=useState(state.current);
  const [hint,say]=useState("");
  const [moving,move]=useState(false);
  const endPass=()=>{
    pointer.current=null;
    clearInterval(keys.current);
    keys.current=null;
    state.current={...state.current,contact:0,needsReturn:false};
    setView(state.current);
    move(false);
  };
  useEffect(()=>()=>clearInterval(keys.current),[]);
  useEffect(()=>{if(paused||blocked) endPass()},[paused,blocked]);
  const start=()=>{
    if(blocked) {warn?.();return false}
    if(paused||closed||state.current.done||pointer.current!==null||keys.current!==null) return false;
    onStart?.();say("");move(true);
    return true;
  };
  const drag=(x,y)=>{
    if(paused||blocked||closed||state.current.done)return;
    const prev=state.current;
    const next=traceLane(prev,x,y);
    state.current=next;
    setView(next);
    if(next.hits>prev.hits){
      AudioEngine.nailCrack();onHit();
    } else if(next.x>prev.x) AudioEngine.scratch();
    if(next.done){
      endPass();AudioEngine.reveal();onFinish();
    }
  };
  latest.current=drag;
  const coords=e=>{
    const r=e.currentTarget.getBoundingClientRect();
    return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
  };
  const down=e=>{
    if(!e.isPrimary||e.button!==0||closed||paused||state.current.done)return;
    const [x,y]=coords(e);
    if(Math.abs(x-state.current.x)>.075 || Math.abs(y-.5)>.155) {
      say(state.current.x===START?"Parti dal cerchio VIA":"Riparti dal cerchio");return;
    }
    if(!start()) return;
    pointer.current=e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag(x,y);
  };
  const keyDown=e=>{
    if(e.code!=="ArrowRight"||e.repeat)return;
    e.preventDefault();
    if(!start())return;
    keys.current=setInterval(()=>latest.current(state.current.x+.012,.5),24);
  };
  const pct=Math.round((view.x-START)*100/(FINISH-START));
  const alert=view.contact!==0||view.needsReturn;
  return <div className="steady97" data-alert={alert} data-finished={view.done} style={{"--pos":view.x*100+"%","--edge":(50-EDGE*100)+"%"}}>
    <div className="rail97" tabIndex={closed?-1:0} role="slider" aria-label="Gratta da VIA al traguardo. Trascina oppure tieni premuta la freccia destra."
      aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-disabled={closed||paused}
      onPointerDown={down} onPointerMove={e=>{
        if(pointer.current!==e.pointerId || paused || blocked) return;
        const before=state.current;
        drag(...coords(e));
        if(state.current.x>before.x) ParticleSystem.spawn(e.clientX,e.clientY,3,false);
      }}
      onPointerUp={e=>{if(pointer.current===e.pointerId){drag(...coords(e));endPass()}}}
      onPointerCancel={endPass} onLostPointerCapture={endPass} onBlur={endPass}
      onKeyDown={keyDown} onKeyUp={e=>{if(e.code==="ArrowRight")endPass()}}>
      <div className="railInfo97"><span>PROVA DI PRECISIONE</span><b key={view.hits} className={view.hits?"k-pop":""}>CONTATTI {view.hits}</b></div>
      <div className="lane97">
        <div className="groove97"/>
        <div className="goal97"/>
        <div className="cut97"/>
        <span className="coin97">{pct===0?"VIA":"›"}</span>
      </div>
      <div className="railHint97" aria-live="polite">
        {alert?"Rosso! Rientra al cerchio":hint || (moving?"Resta al centro":pct?"Riparti dal cerchio":"Trascina da VIA al traguardo")}
        <b>{pct}%</b>
      </div>
      {view.done && <div role="status" className="finish97 k-pop" data-win={won}>
        <small>{view.hits?"CONTATTI "+view.hits:"TRATTO PULITO · ZERO USURA"}</small>
        <strong>{won?"DOPPIO":"NULLA"}</strong>
      </div>}
    </div>
  </div>;
}
