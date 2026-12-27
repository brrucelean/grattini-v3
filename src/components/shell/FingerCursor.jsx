import {useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {assetUrl} from "../../assets/registry.js";
import {Nail} from "./NailArt.jsx";

// Il punto (0,0) sul bordo dell’unghia coincide con il punto di contatto.
export function FingerCursor({state="sana",nail,tool,calm=false,side="dx"}) {
  const pointer=useRef(null);
  const reduced=useRef(calm);
  reduced.current=calm;
  // Un dialogo modale vive sopra ogni z-index del body. Sposta lì l'unico puntatore.
  const [host,setHost]=useState(document.body);
  const position=useRef(null);
  useLayoutEffect(()=>{
    const sync=()=>setHost([...document.querySelectorAll("dialog[open]")].at(-1)||document.body);
    sync();
    const observer=new MutationObserver(records=>{
      if(records.some(r=>r.type==="attributes"||!host.isConnected))sync();
    });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
    return ()=>observer.disconnect();
  },[host]);
  useLayoutEffect(()=>{
    const node=pointer.current;
    let lastX=0,last=0,tilt=0,rest;
    const clear=()=>{
      position.current=null;
      node.hidden=true;
      document.documentElement.classList.remove("rub97");
      clearTimeout(rest);
    };
    function point(e){
      if(e.pointerType==="touch"){clear();return}
      position.current={clientX:e.clientX,clientY:e.clientY,buttons:e.buttons};
      const down=!!(e.buttons&1),now=performance.now();
      if(node.hidden){node.hidden=false;document.documentElement.classList.add("rub97");last=0}
      if(!reduced.current && last && now-last<100 && down) {
        const velocity=(e.clientX-lastX)/Math.max(4,now-last);
        tilt=tilt*.62+.38*Math.max(-8,Math.min(8,velocity*6));
      }else tilt=0;
      node.style.transform="translate3d("+e.clientX+"px,"+e.clientY+"px,0)";
      node.style.setProperty("--bend",tilt+"deg");
      node.dataset.down=down;
      clearTimeout(rest);
      if(tilt)rest=setTimeout(()=>node.style.setProperty("--bend","0deg"),98);
      lastX=e.clientX;last=now;
    }
    if(position.current)point(position.current);
    const names=["pointermove","pointerover","pointerdown","pointerup"];
    names.forEach(event=>window.addEventListener(event,point,true));
    document.addEventListener("pointerleave",clear);
    window.addEventListener("pointercancel",clear,true);
    window.addEventListener("blur",clear);
    return ()=>{const saved=position.current;clear();position.current=saved;names.forEach(event=>window.removeEventListener(event,point,true));
      document.removeEventListener("pointerleave",clear);window.removeEventListener("pointercancel",clear,true);window.removeEventListener("blur",clear)};
  },[host]);
  const sprite=tool?.id && (assetUrl("cursor-item-"+tool.id)||assetUrl("item-"+tool.id));
  // La punta è l'origine. Specchiando solo il disegno la coordinata non cambia.
  return createPortal(<span ref={pointer} hidden className="finger97" data-side={side} data-calm={calm} aria-hidden>
    {sprite ? <img className="grip-cursor" data-grip={tool.id} src={sprite} draggable={false} alt=""/>
      : <ScratchFinger nail={nail||{state}} toe={side==="piede"}/>}
  </span>,host);
}

export function ScratchFinger({nail,toe=false}){
  return (
    <svg viewBox="-12 -4 64 64" shapeRendering="crispEdges">
      {/* La punta in (0,0) resta ferma anche premendo o cambiando lato. */}
      <path stroke="#1b1729" strokeWidth="1.8" strokeLinejoin="round" fill="#99505a"
        d="M0 0L6 1 11 5 15 15 19 21 29 30 36 35 41 43 44 49 24 59 20 52 18 48 9 38 2 29-3 17-6 9-5 4Z"/>
      <path fill="#d9846a" d="M-5 7L-3 3 1 1 6 2 10 6 14 16 18 22 28 31 35 36 40 44 42 48 28 55 26 51 22 46 14 38 5 28 0 17Z"/>
      <path fill="#f3ae86" d="M-4 6L0 1 6 2 10 7 14 18 12 22 6 26 1 17ZM9 28L15 22 19 24 32 35 30 40 24 43 16 37ZM28 47L35 40 38 44 40 49 34 52 31 48Z"/>
      <path fill="#ffdaa9" d="M7 4L10 7 13 16 11 14ZM15 25L19 26 29 34 24 33ZM33 45L36 42 39 47 37 47Z"/>
      <path fill="#af5752" d="M3 25L8 21 14 20 9 23ZM6 28L12 24 15 24 10 26ZM16 41L20 41 26 37 23 41ZM21 45L28 42 33 36 31 41 25 45ZM25 48L31 45 28 48Z"/>
      <g transform={toe?"translate(2.5 8.3) rotate(-17) scale(1.39 1.4)":"translate(2.5 8.3) rotate(-17) scale(1.16 1.4)"}>
        <Nail nail={nail}/>
      </g>
    </svg>
  );
}
