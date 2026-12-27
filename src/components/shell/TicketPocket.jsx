import {useEffect,useRef,useState} from "react";
import {useSlide} from "../shop/useSlide.js";
import {TicketThumb} from "../TicketThumb.jsx";
import {ticketGuide} from "../../data/cards.js";
import {KBtn} from "../kit/Kit.jsx";
import {goldFactor} from "../../utils/gold.js";
import "./ticketPocket.css";

export function TicketPocket({player,onPlay,onClose}) {
  const box=useRef(null);
  const [picked,pick]=useState(0);
  const entries=player.scratchCards.map((card,index)=>({card,index})).filter(e=>e.card.owned);
  const {card,index}=entries[picked]||entries[0]||{};
  const {turn,gesture}=useSlide(picked,entries.length,pick);
  const guide=card && ticketGuide(card);
  const need=card?.requiresGrattatore&&!player.equippedGrattatore;
  useEffect(()=>{
    const dialog=box.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={box} className="pocket97" aria-modal="true" aria-label="Biglietti in tasca"
    onKeyDown={e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();turn(e.key==="ArrowLeft"?-1:1)}}}
    onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===box.current)onClose()}}>
    <div>
      <header><h2>Biglietti in tasca · {entries.length}</h2><KBtn size="small" kind="dark" onClick={onClose}>Chiudi · Esc</KBtn></header>
      {!card ? <p>La tasca è vuota. Trovi i biglietti dal tabaccaio.</p> :
      <main>
        <section aria-label="Sfoglia i biglietti">
          <div className="pocket-fan" {...gesture}>
            {[2,1,0].filter(n=>n<entries.length).map(n=>{
              const at=(picked+n)%entries.length,c=entries[at].card;
              return <button type="button" className={"tm-card pos-"+n} data-audio="card" key={entries[at].index}
                aria-label={c.name+" · "+(at+1)} onClick={()=>turn(n||1)}>
                <TicketThumb card={c} width="100%"/>
              </button>
            })}
          </div>
          {entries.length>1&&<nav>
            <button type="button" aria-label="Precedente" onClick={()=>turn(-1)}>◀</button>
            <span>{picked+1} / {entries.length}　·　Trascina per sfogliare</span>
            <button type="button" aria-label="Successivo" onClick={()=>turn(1)}>▶</button>
          </nav>}
        </section>
        <aside className="k-sheet" aria-live="polite">
          <small>BIGLIETTO　·　N° {String(picked+1).padStart(2,"0")}</small>
          <h3>{card.name}</h3>
          <b>Fino a €{card.maxPrize}{goldFactor(player)>1?"　·　Oro ×"+goldFactor(player):""}</b>
          <p>{guide.how}</p>
          {guide.risk&&<p className="warning">{guide.risk}</p>}
          {need?<p>Prendi un grattatore dallo zaino.</p>:onPlay?
            <KBtn onClick={()=>onPlay(index)}>Gratta</KBtn>:<p>Gratta prima di entrare in una tappa o dal tabaccaio.</p>}
        </aside>
      </main>}
    </div>
  </dialog>
}
