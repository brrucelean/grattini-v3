import {useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import "./tooltip.css";

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
// Misura entrambi i rettangoli. Lascia libero tutto il bersaglio e, in
// basso, lo spazio occupato dalla falange o dall'attrezzo.
export function Tooltip({text,children,color,title,icon}) {
  const box=useRef(null),slip=useRef(null),timer=useRef(0);
  const [shown,show]=useState(false);
  const id=useId();
  const close=()=>{clearTimeout(timer.current);show(false)};
  const open=(delay=155)=>{
    clearTimeout(timer.current);
    if(text)timer.current=setTimeout(()=>show(true),delay);
  };
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useLayoutEffect(()=>{
    if(!shown||!slip.current)return;
    const target=box.current, paper=slip.current;
    const fit=()=>{
      const r=target.getBoundingClientRect(),w=paper.offsetWidth,h=paper.offsetHeight;
      const W=innerWidth,H=innerHeight;
      const x=clamp((r.left+r.right-w)/2,12,W-w-12);
      const y=clamp((r.top+r.bottom-h)/2,12,H-h-12);
      const options=[
        [x,r.top-h-22,"up"],
        [r.left-w-34,y,"left"],
        [r.right+56,y,"right"],
        [x,r.bottom+74,"down"]
      ];
      const fits=([a,b])=>a>=10&&a+w<=W-10&&b>=10&&b+h<=H-10;
      let [a,b,side]=options.find(fits)||[r.left>W/2?12:W-w-12,y,"left"];
      paper.style.left=a+"px";paper.style.top=b+"px";paper.dataset.side=side;
    };
    fit();
    const observer=new ResizeObserver(fit);observer.observe(paper);
    const key=e=>{if(e.key==="Escape")close()};
    const down=e=>{if(e.pointerType!=="touch"||!target.contains(e.target))close()};
    window.addEventListener("resize",fit);
    window.addEventListener("scroll",close,true);
    window.addEventListener("blur",close);
    window.addEventListener("keydown",key);
    document.addEventListener("pointerdown",down,true);
    const control=target.firstElementChild;
    const original=control?.getAttribute("aria-describedby");
    if(control)control.setAttribute("aria-describedby",[original,id].filter(Boolean).join(" "));
    return ()=>{
      observer.disconnect();
      window.removeEventListener("resize",fit);
      window.removeEventListener("scroll",close,true);
      window.removeEventListener("blur",close);
      window.removeEventListener("keydown",key);
      document.removeEventListener("pointerdown",down,true);
      if(control)original?control.setAttribute("aria-describedby",original):control.removeAttribute("aria-describedby");
    };
  },[shown,text,id]);
  const lines=typeof text==="string"?text.trim().split("\n").filter(Boolean):[text];
  const heading=title||((lines.length>1&&lines[0].length<=38)?lines.shift():null);
  const art=icon||((shown&&heading)?box.current?.querySelector("img")?.src:null);
  return <span ref={box} style={{display:"block",flexShrink:0,cursor:"inherit"}}
    onPointerEnter={e=>{if(e.pointerType!=="touch"&&!e.buttons)open()}}
    onPointerLeave={e=>{if(e.pointerType!=="touch")close()}}
    onPointerDownCapture={e=>{if(e.pointerType==="touch"){if(shown)close();else open(0)}else close()}}
    onFocus={e=>{if(e.target.matches(":focus-visible"))open(0)}} onBlur={close}>
    {children}
    {shown&&text&&createPortal(<div ref={slip} id={id} role="tooltip" className="tag97" style={{"--ink":color||"#e2af4d"}}>
      <div className="tag97-paper">
        {heading&&<header>{art&&<img src={art} alt=""/>}<strong>{heading}</strong></header>}
        {lines.map((line,i)=><div key={i}>{line}</div>)}
      </div>
    </div>,document.body)}
  </span>;
}
