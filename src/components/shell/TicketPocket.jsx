import {memo,useEffect,useRef,useState} from "react";
import {TicketThumb} from "../TicketThumb.jsx";
import {ticketGuide} from "../../data/cards.js";
import {KBtn} from "../kit/Kit.jsx";
import {goldFactor} from "../../utils/gold.js";
import {AudioEngine} from "../../audio.js";
import "./ticketPocket.css";

const Mini=memo(({card})=><TicketThumb card={card} width="100%"/>);
const limit=(v,n)=>Math.max(0,Math.min(n-1,v));
function Ribbon({entries,picked,pick}){
  const n=entries.length;
  const row=useRef(null),hand=useRef(null),scroll=useRef(0),last=useRef(0);
  useEffect(()=>{
    const el=row.current;
    if(n<2||!el)return;
    const wheel=e=>{
      if(e.ctrlKey||hand.current)return;
      e.preventDefault();
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if(Math.sign(scroll.current)!==Math.sign(delta))scroll.current=0;
      scroll.current+=delta*(e.deltaMode===1?18:e.deltaMode===2?el.clientWidth:1);
      const step=Math.trunc(scroll.current/62);
      if(step){scroll.current-=step*62;pick(v=>limit(v+step,n))}
    };
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[n,pick]);
  useEffect(()=>{
    const t=performance.now();
    if(t-last.current>58 && last.current)AudioEngine.clink(.19);
    last.current=t;
  },[picked]);
  const unit=Math.min(15,59/Math.max(1,n-1));
  const down=e=>{
    if(!e.isPrimary||e.button!==0||n<2)return;
    const el=e.currentTarget, r=el.getBoundingClientRect();
    const at=e.target.closest("[data-at]");
    hand.current={id:e.pointerId,x:e.clientX,from:picked,click:at?Number(at.dataset.at):null,
      step:Math.max(12,r.width*unit*.008),moved:false,velocity:0,lastX:e.clientX,t:performance.now()};
    el.setPointerCapture(e.pointerId);
  };
  function move(e){
    const g=hand.current;if(!g||g.id!==e.pointerId)return;
    const dist=g.x-e.clientX;
    if(!g.moved&&Math.abs(dist)<5)return;
    g.moved=true;row.current.dataset.drag="true";
    const t=performance.now();
    g.velocity=.5*g.velocity+.5*(g.lastX-e.clientX)/Math.max(8,t-g.t);
    g.lastX=e.clientX;g.t=t;
    pick(limit(g.from+Math.round(dist/g.step),n));
  }
  function finish(e,cancel=false){
    const g=hand.current;if(!g||g.id!==e.pointerId)return;
    hand.current=null;delete row.current.dataset.drag;
    if(cancel)return;
    if(!g.moved){if(g.click!==null)pick(g.click);return}
    const coast=performance.now()-g.t<65&&!matchMedia("(prefers-reduced-motion: reduce)").matches?Math.sign(g.velocity)*Math.min(3,Math.floor(Math.abs(g.velocity)*1.5)):0;
    pick(limit(g.from+Math.round((g.x-e.clientX)/g.step)+coast,n));
  }
  return <section aria-label="Sfoglia i biglietti">
    <div className="pocket-ribbon" ref={row} onPointerDown={down} onPointerMove={move}
      onPointerUp={finish} onLostPointerCapture={e=>finish(e,true)} onPointerCancel={e=>finish(e,true)}
      onDragStart={e=>e.preventDefault()}>
      {entries.map(({card,index},at)=>{
        const center=50+(at-(n-1)/2)*unit;
        const d=(center-50)/30;
        const chosen=at===picked;
        return <button key={index} data-tilt="" data-at={at} aria-label={card.name+" · "+(at+1)+(card.stamped?" · Timbrato":"")} aria-pressed={chosen}
          className="ribbon-card" tabIndex={chosen?0:-1}
          style={{"--pos":center+Math.sign(at-picked)*8.4+"%","--tilt":d*11+"deg","--sag":d*d*3+"cqw","--lift":center+"%",zIndex:chosen?n+2:n-Math.abs(at-picked)}}
          onClick={e=>{if(e.detail===0)pick(at)}}><Mini card={card}/>{card.stamped&&<span className="win-print">VINCENTE</span>}</button>
      })}
    </div>
    {n>1&&<nav>
      <button aria-label="Precedente" disabled={picked===0} onClick={()=>pick(i=>limit(i-1,n))}>◀</button>
      <input type="range" min={1} max={n} value={picked+1} onChange={e=>pick(+e.target.value-1)} aria-label="Scorri i biglietti" aria-valuetext={entries[picked].card.name}/>
      <button aria-label="Successivo" disabled={picked===n-1} onClick={()=>pick(i=>limit(i+1,n))}>▶</button>
      <span>{picked+1} / {n}</span>
    </nav>}
  </section>;
}
export function TicketPocket({player,onPlay,onClose}) {
  const box=useRef(null);
  const [pos,pick]=useState(()=>Math.max(0,player.scratchCards.filter(c=>c.owned).findIndex(c=>c.stamped)));
  const entries=(player.scratchCards||[]).map((card,index)=>({card,index})).filter(e=>e.card?.owned);
  const picked=limit(pos,entries.length);
  const {card,index}=entries[picked]||{};
  const guide=card && ticketGuide(card);
  const need=card?.requiresGrattatore&&!player.equippedGrattatore;
  useEffect(()=>{
    const dialog=box.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const keys=e=>{
    if(!entries.length)return;
    const to={ArrowLeft:picked-1,ArrowRight:picked+1,Home:0,End:entries.length-1}[e.key];
    if(to!==undefined){e.preventDefault();pick(limit(to,entries.length))}
  };
  return <dialog ref={box} className="pocket97" data-empty={!card} aria-modal="true" aria-label="Biglietti in tasca"
    onKeyDown={keys} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===box.current)onClose()}}>
    <div>
      <header><h2>Biglietti in tasca · {entries.length}</h2><KBtn size="small" kind="dark" onClick={onClose}>Chiudi · Esc</KBtn></header>
      {!card?<p className="no-tickets">La tasca è vuota. Trovi i biglietti dal tabaccaio.</p>:<>
        <Ribbon entries={entries} picked={picked} pick={pick}/>
        <aside className="k-sheet" aria-live="polite">
          <div><small>{card.stamped?"TIMBRATO":"BIGLIETTO"}　·　N° {String(picked+1).padStart(2,"0")}</small>
          <h3>{card.name}</h3>
          <b>Fino a €{card.maxPrize}{goldFactor(player)>1?"　·　Oro ×"+goldFactor(player):""}</b></div>
          <div><p>{guide.how}</p>
          {guide.risk&&<p className="warning">{guide.risk}</p>}</div>
          {need?<p>Prendi un grattatore dallo zaino.</p>:onPlay?
            <KBtn onClick={()=>onPlay(index)}>Gratta</KBtn>:<p>Gratta prima di entrare in una tappa o dal tabaccaio.</p>}
        </aside>
      </>}
    </div>
  </dialog>
}
