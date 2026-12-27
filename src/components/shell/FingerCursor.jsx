import {useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {assetUrl} from "../../assets/registry.js";

// Il punto di contatto segue le coordinate client anche quando il tavolo è scalato.
// La coda oscilla intorno alla punta, senza correggere le coordinate della grattata.
export function FingerCursor({state,off}) {
  const pointer=useRef(null);
  useEffect(()=>{
    if(off)return;
    const node=pointer.current;
    let lastX=0,lastY=0,last=0,tilt=0,rest;
    const clear=()=>{node.hidden=true;document.documentElement.classList.remove("rub97");clearTimeout(rest)};
    function point(e){
      if(e.pointerType==="touch" || !e.target?.closest?.(".st-ticket,.rail97,.night97,.cb-card,.casino97")){clear();return}
      const down=!!(e.buttons&1);
      const now=performance.now();
      if(node.hidden){node.hidden=false;document.documentElement.classList.add("rub97");last=0}
      if(last && now-last<100 && down) {
        const flow=(e.clientX-lastX)*1.15+(e.clientY-lastY)*.38;
        tilt=tilt*.52+.48*Math.max(-19,Math.min(19,flow));
      }else tilt=0;
      node.style.transform=`translate3d(${e.clientX-34}px,${e.clientY-2}px,0)`;
      node.style.setProperty("--bend",tilt+"deg");
      node.dataset.down=down;
      clearTimeout(rest);rest=setTimeout(()=>node.style.setProperty("--bend","0deg"),98);
      lastX=e.clientX;lastY=e.clientY;last=now;
    }
    const names=["pointermove","pointerover","pointerdown","pointerup"];
    names.forEach(event=>window.addEventListener(event,point,true));
    document.addEventListener("pointerleave",clear);window.addEventListener("blur",clear);
    return ()=>{clear();names.forEach(event=>window.removeEventListener(event,point,true));
      document.removeEventListener("pointerleave",clear);window.removeEventListener("blur",clear)};
  },[off]);
  return off?null:createPortal(<span ref={pointer} hidden className="finger97" aria-hidden>
    <img key={state} src={assetUrl("cursor-"+state)} alt=""/></span>,document.body);
}
