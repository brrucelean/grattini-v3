import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {assetUrl} from "../../assets/registry.js";
import {AudioEngine} from "../../audio.js";
import {forecast} from "../WearMeter.jsx";
import {useReducedMotion} from "../../hooks/useReducedMotion.js";
import "./cell.css";

const W=600,H=360,BW=104,BH=51;
const locationOf=i=>({x:BW*(i%4)+70+(i>=4?42:0),y:124+BH*Math.floor(i/4)});
const ratio=(x,n)=>x/n*100+"%";

// La tessitura del muro usa un seme locale. Non consuma i tiri della partita.
function paintWall(ctx,holes) {
  let seed=217;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))};
  rect("#1c2226",0,0,W,H);
  for(let j=0;j<8000;j++)rect(rand()>.5?"#c5b49543":"#17101c77",rand()*W,rand()*H,1+rand()*3,1);
  // Le fughe seguono la stessa tessitura anche sui mattoni rimovibili.
  for(let row=-3;row<=4;row++)for(let c=-1;c<=5;c++){
    const x=70+BW*c+(row%2?42:0),y=124+BH*row,i=row*4+c;
    const target=row>=0&&row<2&&c>=0&&c<=3;
    ctx.save();ctx.translate(x,y);
    const shade=Math.floor(rand()*4);
    const rock=new Path2D("M3 4L6 2H68L71 3H99L102 6V39L100 46L96 48H9L3 45Z");
    ctx.fillStyle=target?["#8b523d","#8c5947","#77504a","#80523c"][shade]:["#504845","#4e4642","#4a4845","#3b3e40"][shade];
    ctx.fill(rock);ctx.clip(rock);
    rect("#ffe8b353",3,2,98,2);rect("#e19d6738",3,3,2,42);
    rect("#1a131d88",3,44,98,6);rect("#120d183e",97,4,7,44);
    for(let n=0;n<45;n++)rect(rand()>.5?"#fdcd9b10":"#170d1f1f",rand()*98,rand()*46,rand()*30,rand()*9);
    for(let n=0;n<490;n++)rect(rand()>.5?"#ffe3bd30":"#160e2050",rand()*BW,rand()*BH,rand()*2.2,rand()*1.25);
    for(let n=0;n<2;n++){
      let a=rand()*92,b=rand()*6;
      for(let j=0;j<12;j++){rect("#130f1b8c",a,b,2,2);a+=Math.floor(rand()*5)-2;b+=rand()*2.6}
    }
    ctx.restore();
    // L'apertura attraversa anche la fuga tra due mattoni già staccati.
    if(target&&holes.includes(i)){
      ctx.save();ctx.translate(x,y);
      ctx.clearRect(0,0,BW,BH);
      if(!c||!holes.includes(i-1)){
        rect("#100e17",0,0,9,BH);rect("#3a2627",0,0,5,BH);
      }
      if(c===3||!holes.includes(i+1))rect("#af8066",BW-5,0,5,BH);
      for(let m=0;m<BW;m++){
        const above=Math.floor((m+(row?42:-42))/BW)+c;
        const joins=above>=0&&above<4&&holes.includes(above+(row?0:4));
        if(!row||!joins)rect("#0a0d18",m,0,1,7+Math.sin(m*.36)*1.8);
        if(row||!joins)rect("#9e8267",m,BH-6+Math.sin(m*.65)*2,1,9);
      }
      ctx.restore();
    }
  }
  ctx.globalCompositeOperation="source-atop";
  const light=ctx.createRadialGradient(345,132,22,300,150,334);
  light.addColorStop(0,"#ffdd9240");light.addColorStop(.54,"#0a1a2309");light.addColorStop(1,"#040815ce");
  rect(light,0,0,W,H);
  ctx.save();ctx.transform(1,0,-.52,1,0,0);
  for(let x=390;x<860;x+=68)rect("#a1dcf224",x,0,53,H);
  ctx.restore();
  ctx.globalCompositeOperation="source-over";
}

const point=e=>{
  const b=e.currentTarget.getBoundingClientRect();
  return {x:(e.clientX-b.left)/b.width*BW,y:(e.clientY-b.top)/b.height*BH};
};

export function CellDesk({progress,needed,canEscape,alive,onScratch,active,nail,biome=0}) {
  const refocus=useRef(false),mural=useRef(null),hand=useRef(null),timer=useRef(null),latest=useRef(null);
  const [holes,setHoles]=useState(()=>Array.from({length:progress},(_,i)=>i));
  const [hint,say]=useState("");
  const calm=useReducedMotion();
  const worn=nail?forecast(nail):{};
  const done=progress>=needed,locked=!alive||done||!canEscape;
  useLayoutEffect(()=>{
    paintWall(mural.current.getContext("2d"),holes);
    if(refocus.current)mural.current.parentElement.querySelector("[data-next=true]")?.focus({preventScroll:true});
    refocus.current=false;
  },[holes]);
  const stop=(short=false)=>{
    clearInterval(timer.current);timer.current=null;
    const g=hand.current;
    if(g)g.ctx.clearRect(0,0,BW,BH);
    hand.current=null;
    if(g&&short)say("Allunga il graffio da un lato all’altro.");
  };
  useEffect(()=>{
    const cancel=()=>stop();
    window.addEventListener("blur",cancel);
    return ()=>{window.removeEventListener("blur",cancel);stop()};
  },[]);
  useLayoutEffect(()=>{stop()},[active,locked]);
  const start=(node,id,p,pointer)=>{
    if(hand.current||locked||holes.includes(id))return false;
    const ctx=node.getContext("2d");
    ctx.lineCap="round";
    hand.current={pointer,id,ctx,min:p.x,max:p.x,prev:p};
    say("");return true;
  };
  const drag=p=>{
    const g=hand.current;
    if(!g||locked)return;
    const {prev,ctx}=g;
    if(p.y<0||p.y>BH){stop(true);return}
    const x=Math.min(BW,Math.max(0,p.x));
    if(Math.hypot(x-prev.x,p.y-prev.y)<.8)return;
    g.min=Math.min(x,g.min);g.max=Math.max(x,g.max);
    for(const [color,offset,width] of [["#291b21",0,4],["#fbd08f",1,1.8],["#d19460",4,1]]){
      ctx.beginPath();ctx.moveTo(prev.x,prev.y+offset);ctx.lineTo(x,p.y+offset);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    AudioEngine.scratch(.36);
    g.prev={x,y:p.y};
    if(g.max-g.min>=BW*.58) {
      stop();
      refocus.current=typeof g.pointer==="string";
      setHoles(current=>[...current,g.id]);
      AudioEngine.nailTap(g.id%5);
      onScratch();
    }
  };
  latest.current=drag;
  const key=(e,id)=>{
    if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();
    if(e.repeat)return;
    const left=e.key==="ArrowLeft";
    const origin=left?93:11;
    if(!start(e.currentTarget,id,{x:origin,y:29},e.key))return;
    let n=0;
    timer.current=setInterval(()=>{n++;latest.current({x:origin+(left?-1:1)*n*3,y:29-n*.35})},25);
  };
  const next=Array.from({length:needed},(_,i)=>i).find(i=>!holes.includes(i));
  const last=holes.at(-1);
  return <section className="cell97" aria-label="Fuga dalla cella" data-done={done&&!!alive}
    style={{backgroundImage:"url("+assetUrl("scene-biome-"+biome)+")"}}>
    <canvas className="cell97-wall" aria-hidden="true" ref={mural} width={W} height={H}/>
    <div className="cell97-pipe" aria-hidden="true"><i/><i/></div>
    <div className="cell97-top">
      <div><small>ALA B · CELLA 08</small><h2>{!alive?"Nessuna unghia rimasta":done?"Sei fuori!":"Apriti un varco"}</h2></div>
      <div className="cell97-count" aria-live="polite">
        <span aria-hidden="true">{Array.from({length:needed},(_,i)=><i key={i} data-out={i<progress}/>)}</span>
        {progress}/{needed}
      </div>
    </div>
    {Array.from({length:needed},(_,id)=>{
      const {x,y}=locationOf(id);
      const style={left:ratio(x,W),top:ratio(y,H),width:ratio(BW,W),height:ratio(BH,H)};
      if(holes.includes(id))return id===last&&!calm?<div key={id} style={style} className="cell97-crumble" aria-hidden="true">
        {Array.from({length:12},(_,i)=><i key={i} style={{left:i*8+"%",top:i%3*25+"%",animationDelay:(i%4)*27+"ms"}}/>)}
      </div>:null;
      return <canvas className="cell97-stone" style={style} key={id} width={BW} height={BH}
        role="button" aria-label={"Mattone "+(id+1)+". Tieni premuta la freccia destra o sinistra per grattare."}
        tabIndex={locked?-1:0} aria-disabled={locked} data-next={id===next}
        onPointerDown={e=>{
          if(e.isPrimary&&e.button===0&&start(e.currentTarget,id,point(e),e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e=>{if(e.pointerId===hand.current?.pointer)drag(point(e))}}
        onPointerUp={e=>{if(e.pointerId===hand.current?.pointer){drag(point(e));stop(true)}}}
        onLostPointerCapture={e=>{if(e.pointerId===hand.current?.pointer)stop()}}
        onPointerCancel={()=>stop()}
        onKeyDown={e=>key(e,id)}
        onKeyUp={e=>{if(hand.current?.pointer===e.key)stop(true)}}
        onBlur={()=>{if(hand.current?.id===id)stop()}}/>;
    })}
    {next!=null&&!locked&&<svg aria-hidden="true" className="cell97-mark" viewBox="0 0 104 51"
      style={{left:ratio(locationOf(next).x,W),top:ratio(locationOf(next).y,H),width:ratio(BW,W),height:ratio(BH,H)}}>
      <path d="M12 30L23 22M12 30l11 6M12 30l79-8M91 22l-11-6M91 22l-11 9" stroke="#fce2a4" strokeWidth="2" fill="none"/>
    </svg>}
    <div className="cell97-note" role="status">
      <div>{!alive?"Le dita hanno ceduto.":done?"Il muro è caduto.":hint||"Gratta un mattone in orizzontale."}</div>
      {!locked&&<small>Trascina sulla pietra o tieni premuta una freccia laterale.</small>}
      {!locked&&nail&&<strong data-warn={worn.left===1}>
        {nail.hand==="piede"?"ALLUCE":"DITO "+(active+1)} · {worn.note||(worn.left===1?"Al prossimo graffio "+worn.transition:"Tra "+worn.left+" graffi "+worn.transition)}
      </strong>}
    </div>
  </section>;
}
