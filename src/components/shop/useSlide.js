import {useEffect,useRef} from "react";

// Un gesto di trackpad, inclusa la coda inerziale, sfoglia una pagina.
// Se la mano si è spostata, il rilascio non deve mai comprare un biglietto.
export function useSlide(index,pages,setPage){
  const row=useRef(null), hand=useRef(null), dragged=useRef(false);
  const turn=step=>{
    if(pages<2)return;
    const el=row.current;
    if(el&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
      el.animate([{translate:step*70+"px 0",opacity:.42},{translate:"0 0",opacity:1}],{duration:225,easing:"ease-out"});
    setPage((index+pages+step)%pages);
  };
  const page=useRef(null);
  page.current=turn;
  useEffect(()=>{
    const el=row.current;
    if(!el)return;
    let distance=0,latched=false,timer;
    function wheel(e){
      if(pages<2||e.ctrlKey||hand.current)return;
      const delta=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;
      if(!delta||(!e.shiftKey&&Math.abs(delta)<Math.abs(e.deltaY)))return;
      e.preventDefault();
      clearTimeout(timer);
      timer=setTimeout(()=>{distance=0;latched=false},170);
      if(latched)return;
      distance+=delta*(e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1);
      if(Math.abs(distance)>=42){latched=true;page.current(Math.sign(distance))}
    }
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>{clearTimeout(timer);el.removeEventListener("wheel",wheel)};
  },[pages]);
  function release(e,cancel=false){
    const h=hand.current;
    if(!h||e.pointerId!==h.id)return;
    hand.current=null;
    const dx=e.clientX-h.x;
    const el=row.current;
    el.style.translate="";delete el.dataset.dragging;
    if(cancel){dragged.current=true;return}
    if(Math.hypot(dx,e.clientY-h.y)>7)dragged.current=true;
    if(pages>1&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(e.clientY-h.y))turn(dx<0?1:-1);
  }
  return {turn,gesture:{
    ref:row,
    onDragStart:e=>e.preventDefault(),
    onPointerDownCapture:e=>{
      if(!e.isPrimary||e.button!==0)return;
      dragged.current=false;
      hand.current={id:e.pointerId,x:e.clientX,y:e.clientY};
      e.target.setPointerCapture(e.pointerId);
    },
    onPointerMove:e=>{
      const h=hand.current;
      if(!h||h.id!==e.pointerId)return;
      const dx=e.clientX-h.x;
      if(Math.hypot(dx,e.clientY-h.y)>7)dragged.current=true;
      if(pages>1&&dragged.current){
        row.current.dataset.dragging="";
        row.current.style.translate=Math.max(-120,Math.min(120,dx*.66))+"px 0";
      }
    },
    onClickCapture:e=>{if(dragged.current&&e.detail!==0){e.stopPropagation();e.preventDefault()}},
    onPointerUp:e=>release(e),onPointerCancel:e=>release(e,true),onLostPointerCapture:e=>release(e,true)
  }};
}
