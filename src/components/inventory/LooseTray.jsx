import {useEffect,useRef,useState} from "react";
import {HEIGHT,WIDTH,bodiesFor,settle} from "../../utils/loose.js";
import {useReducedMotion} from "../../hooks/useReducedMotion.js";
import {AudioEngine} from "../../audio.js";
import {Asset} from "../Asset.jsx";
import {Pedina} from "../map/Pedina.jsx";
import {KBtn} from "../kit/Kit.jsx";
import {fmtMoney} from "../../utils/money.js";
import "./loose.css";
import {DividedCase} from "./DividedCase.jsx";

function Face({entry,size}) {
  if(entry.paper)return entry.paper;
  if(entry.token)return <Pedina id={entry.id} size={size}/>;
  if(entry.coin)return <span className="cash97" data-copper={entry.coin.value<100} style={{width:size,height:size,fontSize:size*.36,"--stack":Math.min(7,Math.floor(entry.coin.value/100)-1)}}>
    {entry.coin.value<100?entry.coin.value+"c":entry.coin.value/100}</span>;
  return <Asset id={"item-"+entry.id} size={size} emoji={entry.emoji}/>;
}

export function LooseTray({entries,kind,stamp,empty,children,archive=false,help,art,emptyNote,depth=HEIGHT,onDoublePick,matchPair,onPair}) {
  const pairing=useRef(null);
  pairing.current={matchPair,onPair};
  const [mixPreview,highlight]=useState(null);
  const base=useRef(null),engine=useRef(null);
  const press=useRef(null),lastClick=useRef(null);
  const quickPick=!!onDoublePick;
  const divided=kind==="market" || kind==="tin" || kind==="apothecary";
  const calm=useReducedMotion();
  const [picked,select]=useState(archive ? entries[0]?.key : null);
  const [preview,peek]=useState(null);
  // L'anteprima sonora non cambia il pezzo sollevato o la reliquia selezionata.
  const browsable=archive && entries[0]?.catalogue;
  const browse=(e,i)=>{
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key];
    if(!step)return;
    e.preventDefault();
    const nodes=Array.from(base.current.querySelectorAll(".loose-piece"));
    if(divided){
      // Salta gli alloggiamenti vuoti anche tra i due vani.
      const horizontal=Math.abs(step)===1;
      const center=node=>{
        const b=node.getBoundingClientRect();
        return [b.left+b.width/2,b.top+b.height/2];
      };
      const [x,y]=center(nodes[i]);
      let next=null,best=Infinity;
      for(const node of nodes){
        const [u,v]=center(node);
        const along=horizontal?u-x:v-y;
        const across=horizontal?v-y:u-x;
        const score=Math.abs(along)+2*Math.abs(across);
        if(along*step>1&&score<best){next=node;best=score}
      }
      next?.focus();
      return;
    }
    nodes[((i+step)%nodes.length+nodes.length)%nodes.length]?.focus();
  };
  const entry=entries.find(e=>e.key===(preview??picked)) || (archive?entries[0]:null);
  const signature=JSON.stringify(entries.map(e=>e.key));
  useEffect(()=>{
    if(divided)return;
    const el=base.current;
    const nodes=Array.from(el.querySelectorAll(".loose-piece"));
    const pieces=bodiesFor(entries,calm,depth);
    let held=null,last=0,frame=0,lastClink=0,until=0,point=null;
    let match=null,lit=[];
    function hilite(a,b,recipe){
      if(match===recipe || (recipe && lit[0]===nodes[a] && lit[1]===nodes[b]))return;
      lit.forEach(node=>delete node.dataset.pair);
      match=recipe;
      lit=recipe?[nodes[a],nodes[b]]:[];
      lit.forEach(node=>node.dataset.pair="true");
      highlight(recipe);
    }
    const seekPair=q=>{
      if(!pairing.current.matchPair||!press.current?.dragged)return;
      const from=pieces.indexOf(held);
      let to=-1,near=Infinity,recipe=null;
      pieces.forEach((v,i)=>{
        if(i===from)return;
        const d=Math.hypot(v.x-q.x,v.y-q.y);
        if(d>v.r*1.14 || d>=near)return;
        const r=pairing.current.matchPair(entries[from],entries[i]);
        if(r){to=i;near=d;recipe=r;}
      });
      hilite(from,to,recipe);
    };
    const gravity={x:0,y:0};
    const draw=()=>{
      pieces.forEach((p,i)=>{
        const node=nodes[i];
        node.style.left=(p.x/WIDTH*100)+"%";node.style.top=(p.y/depth*100)+"%";
        node.style.width=((entries[i].diameter ?? p.r*2)/WIDTH*100)+"%";
        node.style.transform=`translate(-50%, -50%) translateY(${-p.z*.2}px) rotate(${p.a}deg) scale(${1+p.z*.003})`;
        node.style.zIndex=p===held?200:Math.round((entries[i].paper?1:12)+p.z*.4+p.y/40);
        node.style.filter=`drop-shadow(1px ${3+p.z*.24}px ${p.z*.055}px #130c1190)`;
      });
    };
    const tick=t=>{
      frame=0;
      const dt=last?Math.min(.035,(t-last)/1000):.016;last=t;
      if(!calm){
        let force=0;
        for(let i=0;i<3;i++)force=Math.max(force,settle(pieces,held,dt/3,gravity,depth));
        gravity.x*=.93;gravity.y*=.93;
        if(force>128&&t-lastClink>105){AudioEngine.clink(Math.min(1,force/450));lastClink=t}
      }
      draw();
      if(t<until && !calm)frame=requestAnimationFrame(tick);
    };
    const wake=()=>{until=performance.now()+1650;if(!frame)frame=requestAnimationFrame(tick)};
    const coords=e=>{const r=el.getBoundingClientRect();return {x:(e.clientX-r.left)*WIDTH/r.width,y:(e.clientY-r.top)*depth/r.height}};
    let active=null;
    engine.current={
      take(e,i){
        if(!e.isPrimary||e.button!==0||held)return;
        if(quickPick)press.current={id:e.pointerId,x:e.clientX,y:e.clientY,key:entries[i].key};
        point=coords(e);active=e.pointerId;held=pieces[i];held.z=calm?0:56;held.vx=held.vy=held.vz=0;
        e.currentTarget.setPointerCapture(active);select(entries[i].key);AudioEngine.clink(.38);draw();
      },
      stir(e){
        if(!e.isPrimary)return;
        const q=coords(e);
        const start=press.current;
        if(held&&start&&start.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)start.dragged=true;
        if(!calm){el.style.setProperty("--lux",q.x/WIDTH*100+"%");el.style.setProperty("--luy",q.y/depth*100+"%");}
        const dx=q.x-(point?.x??q.x),dy=q.y-(point?.y??q.y);
        point=q;
        if(held){
          held.x=Math.max(held.r,Math.min(WIDTH-held.r,q.x));
          held.y=Math.max(held.r,Math.min(depth-held.r,q.y));
          held.vx=Math.max(-500,Math.min(500,dx*24));held.vy=Math.max(-500,Math.min(500,dy*24));
          seekPair(q);
          if(!calm)held.a=Math.max(-24,Math.min(24,dx));
        }else if(!calm){
          const speed=Math.min(230,Math.hypot(dx,dy)*11);
          gravity.x=(q.x/WIDTH-.5)*215;gravity.y=(q.y/depth-.5)*215;
          for(const p of pieces){
            const x=p.x-q.x,y=p.y-q.y,d=Math.hypot(x,y)||1;
            // Un passaggio lento lascia il tempo di afferrare l'oggetto.
            if(d>p.r+26 || speed<35)continue;
            const f=speed*(1-d/(p.r+26))*.73;
            p.vx+=x/d*f;p.vy+=y/d*f;p.spin+=x/d*f*.6;
          }
        }
        wake();
      },
      release(e){
        if(!held || (e?.pointerId!=null&&e.pointerId!==active))return;
        if(e?.type==="pointerup")seekPair(coords(e));
        const recipe=match;
        hilite(-1,-1,null);
        if(recipe && e?.type==="pointerup")pairing.current.onPair?.(recipe);
        held.spin=held.vx*.6;held=null;active=null;point=null;wake();
      },
      mix(){
        if(calm)return;
        pieces.forEach((p,i)=>{if(p!==held){p.vx=Math.sin(i+1)*510;p.vy=Math.cos(i+1)*460;p.vz=310;p.spin=p.vx*.5}});
        wake();
      }
    };
    draw();wake();
    const blur=()=>engine.current.release();
    window.addEventListener("blur",blur);
    return ()=>{window.removeEventListener("blur",blur);cancelAnimationFrame(frame);engine.current=null};
  },[signature,calm,depth,divided,quickPick]);
  const clickPiece=(e,a)=>{
    select(a.key);
    if(a.audition && e.detail===0)AudioEngine.toolNote(a.id);
    // Solo lo zaino accetta il gesto rapido. Due clic puliti sullo stesso pezzo,
    // niente trascinamenti, attivazioni da tastiera o clic tripli.
    if(!onDoublePick)return;
    const start=press.current,previous=lastClick.current;
    press.current=lastClick.current=null;
    if(!start||start.dragged||start.key!==a.key||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
    if(e.detail===1)lastClick.current=a.key;
    if(e.detail===2&&previous===a.key)onDoublePick(a);
  };
  const button=(a,i)=><button type="button" className="loose-piece" data-tilt={a.paper?"":undefined} data-note={a.paper?"yes":undefined} key={a.key} data-loose={a.key}
            aria-label={a.name} aria-pressed={a===entry}
            data-tool={a.audition?a.id:undefined} data-audition={a.audition?"":undefined}
            onPointerEnter={browsable?e=>{if(!e.buttons && e.pointerType!=="touch")peek(a.key)}:undefined}
            onPointerLeave={browsable?()=>peek(null):undefined}
            onKeyDown={archive?e=>browse(e,i):undefined} onPointerDown={divided?e=>{if(e.isPrimary&&e.button===0)select(a.key)}:e=>engine.current?.take(e,i)}
            onPointerUp={e=>engine.current?.release?.(e)} onLostPointerCapture={e=>engine.current?.release?.(e)}
            onPointerCancel={e=>engine.current?.release?.(e)} onFocus={e=>{if(e.target.matches(":focus-visible")){peek(null);select(a.key)}}}
            onClick={e=>clickPiece(e,a)}>
            {art?art(a):<Face entry={a} size={72}/>}{a.active&&<b>✓</b>}
          </button>;
  return <div className={"loose97 "+kind}>
    <div>
      <div className="loose-case">
        {divided?<DividedCase entries={entries} kind={kind} base={base} engine={engine} calm={calm}
          button={a=>button(a,entries.indexOf(a))}/>:<div ref={base} className="loose-floor" data-stamp={stamp} onPointerMove={e=>engine.current?.stir(e)}>
          {!entries.length&&<p>{empty}</p>}
          {entries.map(button)}
        </div>}
      </div>
      <div className="loose-help"><span>{archive&&!entries.length?"":calm?(onDoublePick?"Tab per scegliere, doppio clic per usare.":"Scegli un pezzo con Tab o con il mouse."):help||"Passa il dito per frugare. Tieni premuto per sollevare."}</span>
        {!calm && entries.length>0&&<KBtn size="small" kind="dark" onClick={()=>engine.current?.mix()}>Scuoti</KBtn>}</div>
    </div>
    <aside aria-live="polite">
      {mixPreview?<div className="loose-note k-sheet"><small>ESPERIMENTO</small><h3 style={{fontSize:72}}>?</h3><p>Rilascia per provare la coppia.</p><strong>Se non funziona, tieni tutto.</strong></div>:entry ? children(entry) : <div className="loose-note k-sheet"><small>RICEVITORIA</small>
        <h3>{stamp}</h3><hr className="k-dash"/><p>{entries.length?"Prendi un pezzo per guardarlo da vicino.":emptyNote||empty}</p></div>}
    </aside>
  </div>;
}

export function PieceInfo({entry:a,action,onAction,disabled=false}) {
  return <div className="loose-note k-sheet" key={a.key}>
    <div className="inspect97" data-tilt={a.paper?"":undefined}><Face entry={a} size={94}/></div>
    <small>{a.coin?"CONTANTE":a.tool?"GRATTATORE":"OGGETTO"}</small>
    <h3>{a.name}</h3><hr className="k-dash"/>
    <p>{a.desc}</p>
    {(a.reason||a.note)&&<strong className="piece-feedback" data-ready={!a.reason} role="status">{a.reason||a.note}</strong>}
    {a.tool&&<p>{a.usesLeft>90?"Usi illimitati":a.usesLeft===1?"1 uso rimasto":a.usesLeft+" usi rimasti"}{a.active?" · In mano":""}</p>}
    {action&&<KBtn disabled={disabled} onClick={onAction}>{action}</KBtn>}
  </div>;
}
export function toolEntries(player) {
  return player.grattatori.map((t,index)=>({...t,index,key:"t"+index+"-"+t.id,tool:true,active:index===player.equippedGrattatore?.inventoryIdx}));
}
export const cashEntry=(value,i)=>({coin:{value},key:"m"+i+"-"+value,name:"€"+fmtMoney(value/100),
  desc:value>100?"Più euro riuniti in un gettone.":value===100?"Un euro. Bordo zigrinato.":"Gli spiccioli rimasti."});
