import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {AudioEngine,ParticleSystem} from "../../audio.js";
import {beginLane,traceLane,restartLane,pathAt,START,FINISH} from "../../utils/steadyHand.js";
import "./steadyHand.css";

const W=1040,H=440;
function printTrack(canvas,route){
  const ctx=canvas.getContext("2d");
  const band=new Path2D();
  for(let x=0;x<=W;x++){
    const {center,edge}=pathAt(x/W,route);
    band.lineTo(x,(center-edge)*H);
  }
  for(let x=W;x>=0;x--){
    const {center,edge}=pathAt(x/W,route);
    band.lineTo(x,(center+edge)*H);
  }
  band.closePath();
  ctx.clearRect(0,0,W,H);
  ctx.strokeStyle="#86212d";ctx.lineWidth=35;ctx.stroke(band);
  ctx.strokeStyle="#ff5940";ctx.lineWidth=21;ctx.stroke(band);
  ctx.strokeStyle="#ffbd7f";ctx.lineWidth=5;ctx.stroke(band);
  ctx.save();ctx.clip(band);
  ctx.fillStyle="#a5afc6";ctx.fillRect(0,0,W,H);
  for(let x=0;x<W+260;x+=88){
    ctx.fillStyle="#d3d8e1";ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+42,0);ctx.lineTo(x-188,H);ctx.lineTo(x-230,H);ctx.fill();
    ctx.fillStyle="#f1f3ea";ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+7,0);ctx.lineTo(x-223,H);ctx.lineTo(x-230,H);ctx.fill();
  }
  ctx.fillStyle="#1923422e";
  for(let y=2;y<H;y+=5)ctx.fillRect(0,y,W,1.5);
  ctx.beginPath();for(let x=0;x<W;x+=2)ctx.lineTo(x,H*pathAt(x/W,route).center);
  ctx.strokeStyle="#354264";ctx.lineWidth=5;ctx.setLineDash([12,12]);ctx.stroke();
  ctx.restore();
  return band;
}
export function SteadyHand({won,closed=false,paused=false,blocked=false,warn,onHit,onFinish,onStart}) {
  const [route]=useState(()=>Math.floor(Math.random()*3));
  const state=useRef(beginLane()),foil=useRef(null),band=useRef(null),pointer=useRef(null),keys=useRef(new Set()),timer=useRef(null),latest=useRef(null);
  const [view,setView]=useState(state.current),[hint,say]=useState("");
  useLayoutEffect(()=>{band.current=printTrack(foil.current,route)},[route]);
  const endPass=()=>{
    pointer.current=null;keys.current.clear();clearInterval(timer.current);timer.current=null;
    state.current=restartLane(state.current,route);setView(state.current);
  };
  useEffect(()=>()=>clearInterval(timer.current),[]);
  useEffect(()=>{if(paused||blocked)endPass()},[paused,blocked]);
  const start=()=>{
    if(blocked){warn?.();return false}
    if(paused||closed||state.current.done||pointer.current!==null||timer.current!==null)return false;
    onStart?.();say("");return true;
  };
  const drag=(x,y)=>{
    if(paused||blocked||closed||state.current.done)return;
    const prev=state.current,next=traceLane(prev,x,y,route);
    state.current=next;setView(next);
    if(next.hits>prev.hits){AudioEngine.nailCrack();onHit?.()}
    if(next.x>prev.x || (!next.needsReturn && x>=START-.03 && x<=prev.x+.018)){
      const ctx=foil.current.getContext("2d");
      ctx.save();ctx.clip(band.current);ctx.globalCompositeOperation="destination-out";ctx.lineCap="round";
      const reached=next.needsReturn ? next.x : Math.min(x,FINISH);
      const yEnd=next.needsReturn ? pathAt(next.x,route).center : y;
      const from=prev.needsReturn ? prev.x : prev.px;
      const yStart=prev.needsReturn ? pathAt(prev.x,route).center : prev.py;
      ctx.beginPath();ctx.moveTo(from*W,yStart*H);ctx.lineTo(reached*W,yEnd*H);
      ctx.lineWidth=47;ctx.stroke();
      for(let j=0;j<16;j++){
        const a=j*.3927,r=22+3*Math.sin(j+reached*W);
        ctx.fillRect(reached*W+Math.cos(a)*r,yEnd*H+Math.sin(a)*r,4,4);
      }
      ctx.restore();AudioEngine.scratch();
    }
    if(next.done){endPass();AudioEngine.reveal();onFinish()}
  };
  latest.current=drag;
  const coords=e=>{const r=e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  const down=e=>{
    if(!e.isPrimary||e.button!==0||closed||paused||state.current.done)return;
    const [x,y]=coords(e),s=state.current;
    if(Math.abs(x-s.x)>.046 || Math.abs(y-pathAt(s.x,route).center)>.112){
      say(s.x===START?"Parti da VIA":"Riparti dalla tacca gialla");return;
    }
    if(!start())return;
    pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);drag(x,y);
  };
  const keyDown=e=>{
    if(!["ArrowUp","ArrowDown","ArrowRight","ArrowLeft"].includes(e.code))return;
    e.preventDefault();if(e.repeat)return;
    if(!timer.current){
      if(!start())return;
      timer.current=setInterval(()=>{
        const s=state.current,k=keys.current;
        const dy=Number(k.has("ArrowDown"))-Number(k.has("ArrowUp"));
        const dx=Number(k.has("ArrowRight"))-Number(k.has("ArrowLeft"));
        latest.current(Math.min(s.x+.009,Math.max(START,s.px+dx*.004)),Math.max(.05,Math.min(.95,s.py+dy*.013)));
      },24);
    }
    keys.current.add(e.code);
  };
  const pct=view.done?100:Math.floor((view.x-START)*100/(FINISH-START));
  const alert=view.contact!==0||view.needsReturn;
  return <div className="steady97" data-alert={alert} data-finished={view.done}>
    <div className="rail97" data-route={route} tabIndex={closed?-1:0} role="slider"
      aria-label="Gratta l’argento da VIA alla bandiera. Con le frecce guida la punta."
      aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-disabled={closed||paused}
      onPointerDown={down} onPointerMove={e=>{
        if(pointer.current!==e.pointerId||paused||blocked)return;
        const before=state.current;drag(...coords(e));
        if(state.current.x>before.x)ParticleSystem.spawn(e.clientX,e.clientY,5,false);
      }}
      onPointerUp={e=>{if(pointer.current===e.pointerId)endPass()}}
      onPointerCancel={endPass} onLostPointerCapture={e=>{if(pointer.current===e.pointerId)endPass()}} onBlur={endPass}
      onKeyDown={keyDown} onKeyUp={e=>{keys.current.delete(e.code);if(timer.current&&!keys.current.size)endPass()}}>
      <canvas ref={foil} width={W} height={H}/>
      <div className="railInfo97"><span>PISTA 0{route+1} · MANO FERMA</span><b key={view.hits} className={view.hits?"k-pop":""}>CONTATTI {view.hits}</b></div>
      <span className="start97">VIA</span><div className="goal97"/>
      <i className="trace97" style={{left:view.x*100+"%",top:pathAt(view.x,route).center*100+"%"}}/>
      {timer.current!==null&&<i className="keytrace97" style={{left:view.px*100+"%",top:view.py*100+"%"}}/>}
      <div className="railHint97" aria-live="polite">
        {view.done?"Traguardo":alert?"Rosso! Torna alla tacca":hint || (pointer.current!=null||timer.current?"Segui l’argento":pct?"Riparti dalla tacca gialla":"Gratta da VIA alla bandiera")}
        <b>{pct}%</b>
      </div>
      {view.done && <div role="status" className="finish97 k-pop" data-win={won}>
        <small>{view.hits?"CONTATTI "+view.hits:"TRATTO PULITO · ZERO USURA"}</small>
        <strong>{won?"DOPPIO":"NULLA"}</strong>
      </div>}
    </div>
  </div>;
}
