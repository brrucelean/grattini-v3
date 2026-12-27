import {useRef} from "react";
import {assetUrl} from "../../assets/registry.js";
import {AudioEngine} from "../../audio.js";
import {TOKENS,TOKEN_RARITY} from "../../data/tokens.js";
import {Pedina} from "../map/Pedina.jsx";
import "./bench.css";

function Specimen({id}){
  const grip=useRef(null);
  function turn(el,n){el.style.setProperty("--turn",Math.max(-64,Math.min(64,n))+"deg")}
  return <div className="tb-piece" role="img" aria-label={TOKENS[id].name+" · trascina per ruotare"} tabIndex={0} data-tilt=""
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.currentTarget.setPointerCapture(e.pointerId);
      grip.current=e.clientX;
    }}
    onPointerMove={e=>{
      if(grip.current!==null&&e.isPrimary)turn(e.currentTarget,(e.clientX-grip.current)*.84);
    }}
    onLostPointerCapture={e=>{grip.current=null;turn(e.currentTarget,0)}}
    onKeyDown={e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();turn(e.currentTarget,e.key==="ArrowLeft"?-46:46);
      }
    }}
    onKeyUp={e=>turn(e.currentTarget,0)} onBlur={e=>turn(e.currentTarget,0)}>
    <div className="tb-spin">
      {[-8,-6,-4,-2,0].map(z=><span key={z} style={{transform:"translateZ("+z+"px)"}}><Pedina id={id} size="100%"/></span>)}
      <i style={{maskImage:'url("'+assetUrl("pedina-"+id)+'")'}}/>
    </div>
  </div>
}

export function TokenBench({ids,selected,onSelect,label,children}){
  const piece=TOKENS[selected];
  if(!piece)return null;
  const perPage=ids.length<=10?10:8, pages=Math.ceil(ids.length/perPage);
  const page=Math.max(0,Math.floor(ids.indexOf(selected)/perPage));
  const visible=ids.slice(page*perPage,(page+1)*perPage);
  const pick=id=>{if(id!==selected){AudioEngine.clink(.36);onSelect(id)}};
  return <div className="token-bench">
    <div className="tb-steel">
      <Specimen key={selected} id={selected}/>
      <div className="tb-box" style={{"--cols":visible.length>8?5:visible.length>4?Math.ceil(visible.length/2):visible.length}}>
        <div className="tb-lid"><span>IL PEDINARO</span></div>
        <div className="tb-foam">
          {visible.map(id=><button type="button" key={id} aria-label={TOKENS[id].name+" · "+label(id)}
            aria-pressed={id===selected} onClick={()=>pick(id)}>
            <Pedina id={id} size="100%"/>
            {ids.length<=2&&<small>{label(id)}</small>}
          </button>)}
        </div>
        <div className="tb-handle"/>
      </div>
      {pages>1&&<div className="tb-nav">
        <button aria-label="Pedine precedenti" onClick={()=>pick(ids[((page+pages-1)%pages)*perPage])}>◀</button>
        {page+1} / {pages}
        <button aria-label="Pedine successive" onClick={()=>pick(ids[((page+1)%pages)*perPage])}>▶</button>
      </div>}
    </div>
    <div className="tb-info">
      <div className="tb-spec">
        <small>{TOKEN_RARITY[piece.rarity].label}　·　{label(selected)}</small>
        <h3>{piece.name}</h3>
        <dl>{[["pro","Vantaggio"],["contro","Rischio"],["quando","Quando"]].map(([key,title])=>
          piece[key]&&<div key={key}><dt data-kind={key}>{title}</dt><dd>{piece[key]}</dd></div>)}</dl>
      </div>
      {children}
    </div>
  </div>
}
