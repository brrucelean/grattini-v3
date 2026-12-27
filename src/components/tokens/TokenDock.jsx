import { pouchCapacity, liraChance } from "../../utils/tokens.js";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { TOKENS } from "../../data/tokens.js";
import { Pedina } from "../map/Pedina.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { TokenBench } from "./TokenBench.jsx";
import { AudioEngine } from "../../audio.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import "../shell/shell.css";

export function TokenDock({tokens,canSwap=false,onEquip}) {
  const box=useRef(null),hand=useRef(null),engine=useRef(null),skip=useRef(false);
  const [detail,show]=useState(null), [drag,setDrag]=useState(null);
  const calm=useReducedMotion();
  const [sheet,setSheet]=useState(0);
  const all=tokens?.pouch||[];
  const sheets=all.length>10?Math.ceil(all.length/8):1;
  const page=Math.min(sheet,sheets-1);
  const ids=sheets>1?all.slice(page*8,(page+1)*8):all;
  const signature=ids.join(",");
  useEffect(()=>{
    const tray=box.current;
    if(!tray)return;
    const nodes=Array.from(tray.children);
    let frame=0,last=0,until=0;
    const pieces=nodes.map((node,i)=>({node,x:(i+1)/(nodes.length+1),v:0,z:0,vz:0}));
    const draw=()=>pieces.forEach(p=>{
      p.node.style.left=p.x*100+"%";
      p.node.style.transform=`translate(-50%,${-p.z}px) rotate(${(p.x-.5)*68}deg)`;
    });
    function tick(t){
      frame=0;const dt=Math.min(.032,(t-last)/1000);last=t;
      const gap=45/tray.clientWidth;
      for(const p of pieces){
        p.x+=dt*p.v;p.v*=Math.exp(-dt*3);
        if(p.z||p.vz){p.z+=p.vz*dt;p.vz-=1100*dt;
          if(p.z<=0){p.vz=p.vz<-90?-p.vz*.33:0;p.z=0;AudioEngine.clink(.37)}}
      }
      for(let k=0;k<4;k++){
        pieces.sort((a,b)=>a.x-b.x);
        pieces.forEach((p,i)=>{
          const a=pieces[i-1];
          if(a && p.x-a.x<gap){
            const d=(gap-p.x+a.x)/2;
            a.x-=d;p.x+=d;
            const kick=(a.v-p.v)*.87;
            if(kick>0){p.v+=kick;a.v-=kick;if(kick>.17)AudioEngine.clink(.32)}
          }
          if(p.x<gap*.53 || p.x>1-gap*.53){p.x=Math.min(1-gap*.53,Math.max(gap*.53,p.x));p.v*=-.59}
        });
      }
      draw();if(t<until)frame=requestAnimationFrame(tick);
    }
    function wake(){until=performance.now()+1650;if(!frame)frame=requestAnimationFrame(tick)}
    engine.current={
      nudge(e){
        if(calm||hand.current||Math.abs(e.movementX)<3)return;
        const b=tray.getBoundingClientRect();
        for(const p of pieces)if(Math.abs(p.x*b.width-e.clientX+b.left)<28)p.v=Math.max(-.84,Math.min(.84,e.movementX*.033));
        wake();
      },
      drop(node,x,v){
        const p=pieces.find(p=>p.node===node);if(!p)return;
        const b=tray.getBoundingClientRect();
        const to=Math.max(.055,Math.min(.945,(x-b.left)/b.width));
        if(calm){const other=pieces.find(q=>q!==p&&Math.abs(q.x-to)<46/b.width);if(other)other.x=p.x}
        p.x=to;p.z=calm?0:30;p.v=calm?0:v;wake();
      }
    };
    draw();
    const cancel=()=>{hand.current=null;setDrag(null)};
    window.addEventListener("blur",cancel);
    return ()=>{window.removeEventListener("blur",cancel);cancelAnimationFrame(frame)};
  },[signature,calm]);
  const over=e=>document.elementFromPoint(e.clientX,e.clientY);
  function release(e,drop=false){
    const g=hand.current;
    if(!g||g.pointer!==e.pointerId)return;
    hand.current=null;setDrag(null);
    if(!drop||!g.moved)return;
    if(canSwap && over(e)?.closest(".mb-board") && g.id!==tokens.equipped) onEquip?.(g.id);
    else if(over(e)?.closest(".dock-track"))engine.current.drop(e.currentTarget,e.clientX,g.v);
  }
  if(!tokens)return null;
  return <>
    {drag && createPortal(<div aria-hidden className="sh-loose" style={{left:drag.x,top:drag.y}}><Pedina id={drag.id} size={52}/></div>,document.body)}
    <section className="sh-dock dock97" aria-label="Custodia pedine" data-drag={drag?(drag.over?"over":"active"):undefined}>
      <div><span className="k-label">Pedine · {all.length}{sheets===1&&"/"+pouchCapacity(tokens)}</span>
        {sheets>1?<nav className="god-pages" aria-label="Pagine pedine">
          <button aria-label="Pedine precedenti" onClick={()=>setSheet((page+sheets-1)%sheets)}>◀</button>
          {page+1}/{sheets}
          <button aria-label="Pedine successive" onClick={()=>setSheet((page+1)%sheets)}>▶</button>
        </nav>:<small>{canSwap?"Trascina sulla mappa":"Custodia"}</small>}</div>
      <div ref={box} className="dock-track" onPointerMove={e=>engine.current?.nudge(e)}>
        {ids.map(id=><button type="button" key={id} data-id={id} aria-pressed={id===tokens.equipped} aria-label={TOKENS[id].name}
          style={{opacity:drag?.id===id?0:1}} onDragStart={e=>e.preventDefault()}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return;
            skip.current=false;e.currentTarget.setPointerCapture(e.pointerId);
            hand.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,id,moved:false,v:0};
          }}
          onPointerMove={e=>{
            const g=hand.current;
            if(!g||g.pointer!==e.pointerId||(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<5))return;
            g.moved=skip.current=true;g.v=Math.max(-1.6,Math.min(1.6,e.movementX*.048));
            setDrag({x:e.clientX,y:e.clientY,id,over:canSwap&&!!over(e)?.closest(".mb-board")});
          }}
          onPointerUp={e=>release(e,true)} onLostPointerCapture={e=>release(e)} onPointerCancel={e=>release(e)}
          onClick={e=>{if(!e.detail||!skip.current)show(id)}}><Pedina id={id} size={40}/></button>)}
      </div>
      <button className="dock-name" onClick={()=>show(tokens.equipped)}><small>{drag?"In mano":"In uso"}</small>{TOKENS[drag?.id||tokens.equipped].name}</button>
    </section>
    {detail&&<KWindow title="Pedina" width={790} onClose={()=>show(null)} footer={<>
      {canSwap&&detail!==tokens.equipped&&<KBtn onClick={()=>{onEquip(detail);show(null)}}>Usa</KBtn>}
      <KBtn kind="plain" onClick={()=>show(null)}>Chiudi</KBtn></>}>
      <TokenBench ids={all} selected={detail} onSelect={show} label={id=>id===tokens.equipped?"In uso":"Riserva"}/>
      {detail==="pellicola" && <p className="token-status">Rullino · {tokens.counters.portraits?.length||0}/3 · {tokens.counters.portraits?.join(" · ") || "Nessun ritratto"}</p>}
      {detail==="lira99" && <p className="token-status">Prossimo tabaccaio · {Math.round(liraChance(tokens)*100)}% di accettazione</p>}
      {detail==="debito" && <p className="token-status">{tokens.counters.debitoPaid?"Anticipo già riscosso":"Anticipo disponibile · €30"}</p>}</KWindow>}
  </>;
}
