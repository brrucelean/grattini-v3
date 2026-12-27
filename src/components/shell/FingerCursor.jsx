import {useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {Nail,Toe,wornImplant} from "./NailArt.jsx";


// Le coordinate indicano il bordo libero dell'unghia nella texture, incluse
// le aree trasparenti. La rotazione è sempre intorno al punto di grattata.
const scratchArea="[data-scratch-field],.victory-foil,.cell97-stone[aria-disabled=false],.st-ticket canvas:not([aria-disabled=true]),.cb-card[aria-disabled=false],.rail97[aria-disabled=false],.night97 canvas:not([aria-disabled=true]),.casino97 canvas:not([aria-disabled=true])";

export function FingerCursor({state,nail,off,calm=false,side="dx"}) {
  const pointer=useRef(null);
  useEffect(()=>{
    if(off)return;
    const node=pointer.current;
    let lastX=0,last=0,tilt=0,rest;
    const clear=()=>{
      node.hidden=true;
      document.documentElement.classList.remove("rub97");
      clearTimeout(rest);
    };
    function point(e){
      if(e.pointerType==="touch" || !e.target?.closest?.(scratchArea)){clear();return}
      const down=!!(e.buttons&1),now=performance.now();
      if(node.hidden){node.hidden=false;document.documentElement.classList.add("rub97");last=0}
      if(!calm && last && now-last<100 && down) {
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
    const names=["pointermove","pointerover","pointerdown","pointerup"];
    names.forEach(event=>window.addEventListener(event,point,true));
    document.addEventListener("pointerleave",clear);
    window.addEventListener("pointercancel",clear,true);
    window.addEventListener("blur",clear);
    return ()=>{clear();names.forEach(event=>window.removeEventListener(event,point,true));
      document.removeEventListener("pointerleave",clear);window.removeEventListener("pointercancel",clear,true);window.removeEventListener("blur",clear)};
  },[off,calm]);
  // La punta è l'origine. Specchiando solo il disegno la coordinata non cambia.
  return off?null:createPortal(<span ref={pointer} hidden className="finger97" data-side={side} data-calm={calm} aria-hidden>
    {side==="piede"&&!(nail&&wornImplant(nail))?<Toe nail={nail||{state}} size="100%"/>:
    <ScratchFinger nail={nail||{state}}/>}
  </span>,document.body);
}

export function ScratchFinger({nail}){
  return (
    <svg viewBox="-12 -4 64 80" shapeRendering="crispEdges">
      {/* La punta in (0,0) resta ferma anche premendo o cambiando lato. */}
      <path stroke="#1b1729" strokeWidth="1.8" strokeLinejoin="round" fill="#99505a"
        d="M0 0L6 1 11 5 15 15 19 21 29 30 36 35 41 43 52 68 31 79 22 53 18 48 9 38 2 29-3 17-6 9-5 4Z"/>
      <path fill="#d9846a" d="M-5 7L-3 3 1 1 6 2 10 6 14 16 18 22 28 31 35 36 40 44 51 68 36 75 26 51 22 46 14 38 5 28 0 17Z"/>
      <path fill="#f3ae86" d="M-4 6L0 1 6 2 10 7 14 18 12 22 6 26 1 17ZM9 28L15 22 19 24 32 35 30 40 24 43 16 37ZM28 47L35 40 39 45 50 69 43 72 35 56Z"/>
      <path fill="#ffdaa9" d="M7 4L10 7 13 16 11 14ZM15 25L19 26 29 34 24 33ZM33 45L36 42 39 47 37 47Z"/>
      <path fill="#af5752" d="M3 25L8 21 14 20 9 23ZM6 28L12 24 15 24 10 26ZM16 41L20 41 26 37 23 41ZM21 45L28 42 33 36 31 41 25 45ZM25 48L31 45 28 48Z"/>
      <g transform="translate(2.5 8.3) rotate(-17) scale(1.16 1.4)">
        <Nail nail={nail}/>
      </g>
    </svg>
  );
}
