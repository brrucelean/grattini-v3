import { useEffect, useRef, useState } from "react";
import { GRATTATORE_DEFS } from "../../data/items.js";
import { AudioEngine } from "../../audio.js";
import { Asset } from "../Asset.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { VolumeControl } from "../shell/VolumeControl.jsx";
import "./toolCase.css";

const ids = Object.keys(GRATTATORE_DEFS);

export function ToolCase({ onClose }) {
  const [picked, setPicked] = useState(ids[0]);
  const current = GRATTATORE_DEFS[picked];
  const grid = useRef(null);
  const touched = useRef(null);
  const scrub = e => {
    if (e.pointerType !== "touch" || !touched.current) return;
    const slot = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-audition]");
    if (!slot || slot.dataset.tool === touched.current) return;
    touched.current = slot.dataset.tool;
    setPicked(touched.current);
    AudioEngine.toolNote(touched.current, e.clientX / window.innerWidth - .5);
  };
  useEffect(() => {
    const prior = document.querySelector(".tm-stubs [aria-haspopup=dialog]") || document.activeElement;
    const modal = grid.current.closest('[role="dialog"]');
    modal.querySelector(".k-btn").focus({preventScroll:true});
    const trap = e => {
      if(e.key !== "Tab") return;
      const all = modal.querySelectorAll('button:not(:disabled),input');
      const first=all[0], last=all[all.length-1];
      if (e.shiftKey && document.activeElement===first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement===last) { e.preventDefault(); first.focus(); }
    };
    modal.addEventListener("keydown",trap);
    return () => {modal.removeEventListener("keydown",trap);prior?.focus({preventScroll:true});};
  }, []);
  return <KWindow title="Grattatori" width={1010} onClose={onClose}
    headRight={<><VolumeControl/><KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
    <div className="case97">
      <div ref={grid} className="case97-tray" role="group" aria-label="Prova i grattatori"
        onPointerDown={e=>{if(e.pointerType==="touch") touched.current=e.target.closest("[data-tool]")?.dataset.tool;}}
        onPointerMove={scrub} onPointerCancel={()=>{touched.current=null;}}
        onPointerUp={()=>{touched.current=null;}}>
        {ids.map((id,i)=><button type="button" key={id} data-tool={id} data-audition="" data-tilt=""
          aria-label={GRATTATORE_DEFS[id].name} aria-pressed={picked===id}
          onPointerEnter={()=>setPicked(id)} onFocus={()=>setPicked(id)}
          onClick={e=>{
            if(e.detail===0){ setPicked(id); AudioEngine.toolNote(id); }
            else if(e.nativeEvent.pointerType!=="touch") setPicked(id);
          }}
          onKeyDown={e=>{
            const step = {ArrowRight:1,ArrowLeft:-1,ArrowUp:-5,ArrowDown:5}[e.key];
            if(step){e.preventDefault();grid.current.children[(i+step+ids.length)%ids.length].focus();}
          }}>
          <span className="case97-slot k-foil">
            <small>{String(i+1).padStart(2,"0")}</small>
            <Asset id={"item-"+id} size={80} />
          </span>
        </button>)}
      </div>
      <section className="case97-note" aria-live="polite">
        <header>SERIE ’97 <span>{String(ids.indexOf(picked)+1).padStart(2,"0")}/{ids.length}</span></header>
        <div className="case97-display"><Asset key={picked} id={"item-"+picked} size={130}/></div>
        <h3>{current.name}</h3>
        <p>{current.desc}</p>
        <footer>Scorri sugli oggetti per sentirli. Puoi usare anche le frecce.</footer>
      </section>
    </div>
  </KWindow>;
}
