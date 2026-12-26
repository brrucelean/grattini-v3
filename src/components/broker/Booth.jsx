import { useEffect, useRef } from "react";
import portrait from "./broker.webp";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";

// Disegno nel riferimento a 768 px. La maschera delle palpebre resta sul
// volto, le pupille si muovono sotto. Il riflesso ha un tempo tutto suo.
function eye(ctx,x,y,dx,dy,blink) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.moveTo(-22,5); ctx.lineTo(-14,-4); ctx.lineTo(-7,-8);
  ctx.lineTo(9,-8); ctx.lineTo(19,-4); ctx.lineTo(24,5);
  ctx.lineTo(12,11); ctx.lineTo(-5,12); ctx.lineTo(-16,9);ctx.closePath();
  ctx.clip();
  ctx.fillStyle="#c09479";ctx.fillRect(-24,-9,50,24);
  ctx.fillStyle="#e1c4a0";ctx.fillRect(-24,0,50,10);
  ctx.fillStyle="#251115";ctx.beginPath();ctx.arc(dx,dy,11,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#100b15";ctx.fillRect(dx-6,dy-6,12,12);
  ctx.fillStyle="#fff6c1";ctx.fillRect(dx-5,dy-3,3,3);
  const lid = -7+Math.round(19*blink);
  ctx.fillStyle="#8d513a";ctx.fillRect(-24,-9,50,9+lid);
  ctx.fillStyle="#30151c";ctx.fillRect(-24,lid,50,3);
  ctx.restore();
}

export function Booth({hit, focus, speaking}) {
  const booth=useRef(null), actor=useRef(null), glass=useRef(null);
  const action=useRef({});
  action.current={focus,speaking};
  const calm=useReducedMotion();
  useEffect(()=>{
    const img=new Image(), wall=booth.current, face=actor.current;
    const a=face.getContext("2d"), b=glass.current.getContext("2d");
    let timer, last=0, x=0, y=0, tx=0, ty=0, lastLook=-1000, ready=false;
    const start=performance.now();
    const draw=(ctx,now,reflection)=>{
      const t=now+(reflection?420:0);
      const hesitate=now-lastLook>1700 && t%7600>2480 && t%7600<3200;
      const dx=hesitate?8:Math.round(reflection?-x:x);
      const dy=hesitate?0:Math.round(y);
      const blink=Math.max(0,1-Math.abs(t%4300-2910)/110);
      ctx.clearRect(0,0,768,768);
      ctx.drawImage(img,0,0,768,768);
      eye(ctx,320,241,dx,dy,blink);
      eye(ctx,443,236,dx,dy,blink);
      // Il bordo dell'anello intercetta la luce del terminale.
      if(!calm && !reflection && t%6500>3010 && t%6500<3330) {
        const d=Math.round(5*Math.sin(Math.PI*(t%6500-3010)/320));
        ctx.fillStyle="#fff6bb";
        ctx.fillRect(163-d,684,2*d+2,2);
        ctx.fillRect(163,684-d,2,2*d+2);
      }
      if(action.current.speaking && Math.sin(t*.032)>0) {
        ctx.fillStyle="#301019";ctx.fillRect(367,377,43,5);
        ctx.fillStyle="#b3826d";ctx.fillRect(377,377,26,2);
      }
    };
    const frame=now=>{
      if(!ready)return;
      if(!calm)timer=requestAnimationFrame(frame);
      if(now-last<40&&!calm)return;
      last=now;
      const f=action.current.focus;
      x+=((f?7:tx)-x)*.37; y+=((f?f*2+1:ty)-y)*.38;
      wall.style.setProperty("--pan",Math.round(x*.63)+"px");
      draw(a,now-start,false);
      draw(b,now-start,true);
    };
    const point=e=>{
      const r=face.getBoundingClientRect();
      tx=Math.max(-8,Math.min(8,(e.clientX-r.left-r.width*.5)*18/r.width));
      ty=Math.max(-3,Math.min(5,(e.clientY-r.top-r.height*.31)*12/r.height));
      lastLook=performance.now()-start;
    };
    img.onload=()=>{ready=true;frame(performance.now())};
    img.src=portrait;
    if(!calm) window.addEventListener("pointermove",point,{passive:true});
    return ()=>{ready=false;img.onload=null;cancelAnimationFrame(timer);window.removeEventListener("pointermove",point)};
  },[calm]);
  return <div ref={booth} className={'bk-booth'+(hit?' hit':'')} aria-hidden>
    <div className="bk-drape"/><div className="bk-shutter"/>
    <div className="bk-mirror"><canvas width="768" height="768" ref={glass}/></div>
    <canvas className="bk-actor" width="768" height="768" ref={actor}/>
    <div className="bk-glass"/><div className="bk-counter"/>
  </div>;
}
