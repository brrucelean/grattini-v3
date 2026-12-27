import {currentPrint,printPortrait} from "./print.js";
import {useEffect,useRef} from "react";
import {assetUrl} from "../../assets/registry.js";
import {useReducedMotion} from "../../hooks/useReducedMotion.js";
import {features} from "./features.js";
import "./cast.css";

export function CastPortrait({id, mode=currentPrint(), size=200, style, className="", alt=""}) {
  const who=id.replace(/^spr-/,"");
  const source=assetUrl("spr-"+who);
  const surface=useRef(null);
  const calm=useReducedMotion();
  useEffect(()=>{
    const canvas=surface.current;
    const ctx=canvas.getContext("2d");
    const sourceImg=new Image();
    let img;
    ctx.imageSmoothingEnabled=mode==="original";
    const [eyes=[],radius=0]=features[who]||[];
    let active=false,frame=0,last=0,px=0,py=0,x=0,y=0;
    const point=e=>{
      const r=canvas.getBoundingClientRect();
      px=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width*.5)/r.width));
      py=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height*.34)/r.height));
    };
    const draw=t=>{
      if(!active)return;
      if(!calm&&radius) frame=requestAnimationFrame(draw);
      if(t-last<48&&last)return;
      last=t;
      x+=(px-x)*.35;y+=(py-y)*.35;
      const blink=!calm && (t+who.length*760)%4870<132;
      const dx=Math.round(radius*.55*x),dy=Math.round(radius*.28*y);
      if(!calm)canvas.style.translate=Math.round(x*2)+"px "+Math.round(y)+"px";
      ctx.clearRect(0,0,500,500);
      ctx.drawImage(img,0,0,500,500);
      if(calm)return;
      // Lo sguardo conserva la trama della foto e la forma naturale della palpebra.
      // Solo un piccolo disco intorno all'iride si sposta entro il taglio dell'occhio.
      const sx=img.width/500, sy=img.height/500;
      for(const [u,v] of eyes){
        ctx.save();
        ctx.beginPath();ctx.ellipse(u,v,radius*1.6,radius*.81,0,0,Math.PI*2);ctx.clip();
        if(blink){
          ctx.drawImage(img,(u-radius*2)*sx,(v-radius*1.73)*sy,radius*4*sx,radius*.95*sy,
            u-radius*2,v-radius,radius*4,radius*2);
          ctx.fillStyle="#321a18";ctx.fillRect(u-2*radius,v+1,4*radius,Math.max(1,radius*.29));
        }else if(dx||dy){
          const half=2*radius;
          ctx.drawImage(img,(u-half)*sx,(v-half)*sy,half*2*sx,half*2*sy,
            u-half+dx,v-half+dy,half*2,half*2);
        }
        ctx.restore();
      }
    };
    const develop=()=>{
      if(!sourceImg.naturalWidth)return;
      cancelAnimationFrame(frame);
      img=printPortrait(sourceImg,mode,canvas.clientWidth<192);
      active=true;last=-Infinity;draw(performance.now());
    };
    sourceImg.onload=develop;
    window.addEventListener("film-change",develop);
    sourceImg.src=source;
    if(!calm&&radius)window.addEventListener("pointermove",point,{passive:true});
    return ()=>{window.removeEventListener("film-change",develop);active=false;sourceImg.onload=null;cancelAnimationFrame(frame);window.removeEventListener("pointermove",point)};
  },[source,who,calm,mode]);
  return <span className={"cast-actor "+className} style={{width:size,height:size,...style}} data-actor={who} aria-hidden={!alt||undefined} aria-label={alt||undefined}>
    <canvas data-print={mode} style={mode==="original"?undefined:{imageRendering:"pixelated"}} ref={surface} width={500} height={500}/>
  </span>;
}
