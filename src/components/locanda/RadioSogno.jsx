import { useState, useRef, useEffect } from "react";
import { AudioEngine } from "../../audio.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { fmtMoney } from "../../utils/money.js";

const frequency = x => (88 + x / 5).toFixed(1).replace(".",",");
const phases = ["Le palpebre pesano", "Il letto galleggia", "Silenzio", "Sonno profondo"];
const width = [9,7,5];
function stations() {
  const high = () => 64+Math.random()*21;
  const low = () => 15+Math.random()*21;
  return Math.random()<.5 ? [high(),low(),high()] : [low(),high(),low()];
}

export function RadioSogno({turns=2,scene,room,price,risk,gap,onBack,onRest}) {
  const [bands] = useState(stations);
  const [step, setStep] = useState(0);
  const [value, setValue] = useState(50);
  const [asleep, setAsleep] = useState(false);
  const [locked, setLocked] = useState(false);
  const dial = useRef(null);
  const drag = useRef(null);
  const adjust = next => {
    const clamped = Math.max(0, Math.min(100, Math.round(next*2)/2));
    if (clamped!==value) AudioEngine.radioStatic(clamped);
    setValue(clamped);
  };
  const calm = useReducedMotion();
  const done = step===bands.length;

  useEffect(()=>{
    if (done) return AudioEngine.sleepRadio();
  },[done]);

  const sleep = () => {
    if (gap>0 || asleep) return;
    AudioEngine.breath();
    setAsleep(true);
    onRest(done);
  };

  // Move only the illuminated band and the pickup meter. No frame-by-frame React renders.
  useEffect(()=>{
    if (done || asleep) return;
    const el = dial.current;
    let frame, last=performance.now(), held=0, elapsed=0, caught=false;
    const tune = now => {
      const dt = document.hidden ? 0 : Math.min(now-last,65);
      last=now;
      elapsed+=dt;
      const center = bands[step]+(calm?0:Math.sin(elapsed*.0016)*step*2.7);
      const near = Math.abs(+el.value-center) <= width[step];
      if (near!==caught) {
        caught=near;
        setLocked(near);
        if(near) AudioEngine.nailTap(step);
      }
      held = near ? held+dt : Math.max(0,held-dt*1.5);
      el.parentElement.style.setProperty("--center", center+"%");
      el.parentElement.style.setProperty("--hold", Math.min(1, held/740));
      if (held>=740) {
        if(step<2) AudioEngine.paperNote(step+2);
        setLocked(false);
        setStep(step+1);
      } else frame=requestAnimationFrame(tune);
    };
    frame=requestAnimationFrame(tune);
    return ()=>cancelAnimationFrame(frame);
  },[step,done,calm,bands,asleep]);

  // Durante il sogno casuale resta solo la stanza dietro al messaggio.
  if(asleep) return <img className="inn-room" alt="" src={scene}/>;
  return <div className="inn-night" data-done={done}>
    <img className="inn-room" alt="" src={scene}/>
    <div className="inn-bed-head">
      <button className="inn-exit" onClick={onBack}>‹ Cambia stanza</button>
      <span>{room.name} · {price}</span>
    </div>
    <div className="inn-how" aria-live="polite">
      <strong>Radio Sogno</strong>
      {done ? "Segnale limpido. Chiudi gli occhi quando vuoi." : "Gira la manopola o trascina l’ago. Tienilo nella luce."}
    </div>
    <div className="inn-radio" data-locked={locked||done}>
      <div className="inn-grille"><i>RS</i></div>
      <div className="inn-console">
        <div className="inn-readout">
          <span>{frequency(value)} FM</span>
          <div className="inn-lamps" aria-label={step+" su 3"}>{bands.map((_,i)=><i key={i} data-lit={step>i}/>)}</div>
          <span>{step}/3</span>
        </div>
        <div className="inn-dial" style={{"--range":(width[step]||0)+"%","--needle":value+"%"}}>
          <div className="inn-ticks">{[88,92,96,100,104,108].map(n=><span key={n}>{n}</span>)}</div>
          {!done && <div className="inn-band"/>}
          <div className="inn-pointer"/>
          <input ref={dial} type="range" min="0" max="100" step="0.5" value={value}
            aria-label="Frequenza radio" aria-valuetext={frequency(value)+" FM"} disabled={done}
            onChange={e=>adjust(+e.target.value)}/>
          <div className="inn-meter"/>
        </div>
        <div className="inn-station">{done ? "In onda · Notturno" : locked ? phases[step]+"…" : "Cerca il segnale"}</div>
      </div>
      <div className="inn-knob-area" aria-hidden="true"
        onPointerDown={e=>{
          if(done || e.button!==0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current={x:e.clientX, y:e.clientY, value, scale:52/e.currentTarget.getBoundingClientRect().width};
        }}
        onPointerMove={e=>{
          const start=drag.current;
          if(!done && start && e.currentTarget.hasPointerCapture(e.pointerId))
            adjust(start.value + ((e.clientX-start.x)+(start.y-e.clientY))*start.scale);
        }}
        onLostPointerCapture={()=>{drag.current=null}}
        onWheel={e=>{if(!done)adjust(value-Math.sign(e.deltaY)*2)}}>
        <div className="inn-knob" style={{transform:"rotate("+(value-50)*2.65+"deg)"}}/>
      </div>
    </div>
    <div className="inn-bed-foot">
      <div><b>{done?"Bonus pronto":"Con 3 segnali"} · +1 Fortuna per {turns} tappe</b>
        <span>{risk || "Nessun furto"}{!done && " · Dormi subito per saltare il bonus"}</span>
      </div>
      <button className="inn-go" disabled={gap>0} onClick={sleep}>
        {gap>0 ? "Mancano €"+fmtMoney(gap) : (done?(room.isFloor?"Dormi col bonus":"Paga e dormi"):"Dormi subito")+" · "+price}
      </button>
    </div>
  </div>;
}
