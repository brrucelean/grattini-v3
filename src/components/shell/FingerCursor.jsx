import {useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {Nail} from "./DealerHand.jsx";
import {assetUrl} from "../../assets/registry.js";

// Le coordinate indicano il bordo libero dell'unghia nella texture, incluse
// le aree trasparenti. La rotazione è sempre intorno al punto di grattata.
const scratchArea=".cell97-stone[aria-disabled=false],.st-ticket canvas:not([aria-disabled=true]),.cb-card[aria-disabled=false],.rail97[aria-disabled=false],.night97 canvas:not([aria-disabled=true]),.casino97 canvas:not([aria-disabled=true])";

export function FingerCursor({state,off,calm=false,side="dx"}) {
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
    {side==="piede"?<img src={assetUrl("nail-"+state)} alt=""/>:
    <svg viewBox="-3 -3 80 74" shapeRendering="crispEdges">
      <g transform="rotate(-23)">
        <path stroke="#181624" strokeWidth="2" fill="#aa5140" d="M0 0H7L12 5 14 17 18 26 23 30 28 24 34 24 39 29 44 29 49 34 53 34 58 40 61 46 61 62 52 75H26L17 68 8 64 4 57 4 48 9 44 3 35-5 18-6 7Z"/>
        <path fill="#dc8057" d="M-5 8L0 1H7L11 6 13 19 18 27 25 32 30 42 21 47 12 43 4 34-4 18ZM24 31l5-6h5l4 5 1 11-6 6-2-9ZM39 33l4-3 5 5 1 9-5 4-4-7ZM49 37l4-2 5 6 2 6-5 3-5-6ZM5 50l6-5 9 3 1 7 11 4 8 10-10 2-13-7-10-6Z"/>
        <path fill="#f3aa74" d="M-5 8L0 1H6L10 6 6 12 5 20 2 23-4 17ZM4 26l4-2 6 3 6 8-7-3-3 6ZM6 50l5-4 5 4-3 7-6-2ZM26 30l4-4h3l3 5-6 1ZM41 33h4l2 5h-4ZM51 38l4 1 1 5Z"/>
        <path fill="#76333a" d="M4 23l4-3 5 1-5 1ZM6 27l5-3 4 1-6 1ZM9 44l9-2 9 7 6-5-3 8-9 2-2-5ZM36 47l5-6 1 8 8-6-5 10 10-3-10 10-1 7-11-8Z"/>
        <g transform="translate(2.5 9) scale(1.34 1.16)"><Nail state={state}/></g>
        <path fill="#151d31" stroke="#101323" strokeWidth="2" d="M21 71L62 56 68 68 30 83Z"/>
        <path fill="#314058" d="M25 71l35-13 3 5-35 13Z"/>
        <path fill="#942438" d="M35 69l4-2 5 10-4 1Z"/>
      </g>
    </svg>}
  </span>,document.body);
}
