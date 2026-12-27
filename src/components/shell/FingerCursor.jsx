import {useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {assetUrl} from "../../assets/registry.js";

// Le coordinate indicano il bordo libero dell'unghia nella texture, incluse
// le aree trasparenti. La rotazione è sempre intorno al punto di grattata.
const tips={sana:49,graffiata:51,sanguinante:51.5,marcia:51,morta:56.5,kawaii:49,polliceVerde:51,unghiaNera:51,piede:51};
const scratchArea=".cell97-stone[aria-disabled=false],.st-ticket canvas:not([aria-disabled=true]),.cb-card[aria-disabled=false],.rail97[aria-disabled=false],.night97 canvas:not([aria-disabled=true]),.casino97 canvas:not([aria-disabled=true])";

export function FingerCursor({state,off,calm=false}) {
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
  const thumb=state==="piede";
  return off?null:createPortal(<span ref={pointer} hidden className="finger97" data-foot={thumb} data-calm={calm} aria-hidden
    style={{"--tip-x":(tips[state]??50)+"%","--tip-y":thumb?"23%":"19.6%"}}>
    {!thumb&&<svg className="bent-joint" viewBox="0 0 120 140" aria-hidden="true">
      <defs><linearGradient id="joint-skin" x1="30%" y1="100%" x2="70%" y2="0%">
        <stop stopColor="#59272a"/><stop offset=".24" stopColor="#ac5140"/><stop offset=".64" stopColor="#e89569"/><stop offset=".91" stopColor="#ffc796"/><stop offset="1" stopColor="#8e4333"/>
      </linearGradient></defs>
      <path d="M3 42 Q1 53 9 69 L23 84 Q46 99 104 133 L126 83 Q79 48 53 36 L44 27Z" fill="url(#joint-skin)" stroke="#4d2729" strokeWidth="2"/>
      <path d="M25 78Q26 57 53 49 M28 81Q38 60 51 58 M43 75Q45 67 59 63" fill="none" stroke="#812e2266" strokeWidth="2"/>
      <path d="M60 51l37 23-19-9Z" fill="#ffdeb4" opacity=".55"/>
    </svg>}
    <img key={state} src={assetUrl("nail-"+state)||assetUrl("nail-sana")} alt=""/>
  </span>,document.body);
}
