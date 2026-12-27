import {currentPrint,printPortrait} from "../cast/print.js";
import { useEffect, useRef } from "react";
import portrait from "./broker.webp";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";

// Disegno nel riferimento a 768 px. La maschera delle palpebre resta sul
// volto, le pupille si muovono sotto.
function eye(ctx,img,x,y,dx,dy,blink) {
  const scale=img.width/768;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.07);
  ctx.beginPath();ctx.ellipse(0,0,20,9,0,0,Math.PI*2);ctx.clip();
  ctx.drawImage(img,(x-28)*scale,(y-16)*scale,56*scale,34*scale,-28+dx,-16+dy,56,34);
  if(blink>0){
    const h=19*blink;
    ctx.drawImage(img,(x-21)*scale,(y-16)*scale,42*scale,8*scale,-21,-10,42,h);
    ctx.fillStyle="#32171a";ctx.fillRect(-21,h-11,42,2);
  }
  ctx.restore();
}

export function Booth({hit, focus, speaking}) {
  const booth=useRef(null), actor=useRef(null);
  const action=useRef({});
  action.current={focus,speaking};
  const calm=useReducedMotion(), mode=currentPrint();
  useEffect(()=>{
    let img;
    const sourceImg=new Image(), wall=booth.current, face=actor.current;
    const a=face.getContext("2d");
    a.imageSmoothingEnabled=mode==="original";
    let timer, last=0, x=0, y=0, tx=0, ty=0, lastLook=-1000, ready=false;
    const start=performance.now();
    const draw=(ctx,t)=>{
      const now=t;
      const hesitate=action.current.focus!=="cash" && now-lastLook>1700 && t%7600>2480 && t%7600<3200;
      const dx=hesitate?8:Math.round(x);
      const dy=hesitate?0:Math.round(y);
      const blink=Math.max(0,1-Math.abs(t%4300-2910)/110);
      ctx.clearRect(0,0,768,768);
      ctx.drawImage(img,0,0,768,768);
      eye(ctx,img,326,247,dx*.65,dy*.58,blink);
      eye(ctx,img,444,242,dx*.65,dy*.58,blink);
      // Il bordo dell'anello intercetta la luce del terminale.
      if(!calm && t%6500>3010 && t%6500<3330) {
        const d=Math.round(5*Math.sin(Math.PI*(t%6500-3010)/320));
        ctx.fillStyle="#fff6bb";
        ctx.fillRect(166-d,696,2*d+2,2);
        ctx.fillRect(166,696-d,2,2*d+2);
      }
      if(action.current.speaking && Math.sin(t*.032)>0) {
        ctx.fillStyle="#29111499";ctx.beginPath();ctx.ellipse(388,378,22,1.8,-.03,0,Math.PI*2);ctx.fill();
      }
    };
    const frame=now=>{
      if(!ready)return;
      if(!calm)timer=requestAnimationFrame(frame);
      if(now-last<40&&!calm)return;
      last=now;
      const f=action.current.focus;
      x+=((f==="cash"?8:f?7:tx)-x)*.37; y+=((f==="cash"?-4:f?f*2+1:ty)-y)*.38;
      wall.style.setProperty("--pan",Math.round(x*.63)+"px");
      draw(a,now-start);
    };
    const point=e=>{
      const r=face.getBoundingClientRect();
      tx=Math.max(-8,Math.min(8,(e.clientX-r.left-r.width*.5)*18/r.width));
      ty=Math.max(-3,Math.min(5,(e.clientY-r.top-r.height*.31)*12/r.height));
      lastLook=performance.now()-start;
    };
    sourceImg.onload=()=>{img=printPortrait(sourceImg,mode);ready=true;frame(performance.now())};
    sourceImg.src=portrait;
    if(!calm) window.addEventListener("pointermove",point,{passive:true});
    return ()=>{ready=false;sourceImg.onload=null;cancelAnimationFrame(timer);window.removeEventListener("pointermove",point)};
  },[calm,mode]);
  return <div ref={booth} className={'bk-booth'+(hit?' hit':'')} aria-hidden>
    <div className="bk-drape"/><div className="bk-shutter"/>
    <div className="bk-mirror"><span>T<small>TABACCHI</small></span></div>
    <canvas data-print={mode} style={mode==="original"?undefined:{imageRendering:"pixelated"}} className="bk-actor" width="768" height="768" ref={actor}/>
    <div className="bk-glass"/><div className="bk-counter"/>
  </div>;
}
