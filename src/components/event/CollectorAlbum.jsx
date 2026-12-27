import {useEffect,useState} from "react";
import {CARD_TYPES} from "../../data/cards.js";
import {collectorOffer,collectorQuote} from "../../utils/npcEncounters.js";
import {TicketThumb} from "../TicketThumb.jsx";
import {AudioEngine} from "../../audio.js";
import "./album.css";

const perPage=6;
const pages=Math.ceil(CARD_TYPES.length/perPage);
export function CollectorAlbum({player,onBack,onSell}){
  const cards=player.grattedCards || [];
  const [picked,pick]=useState([]);
  const [page,show]=useState(0);
  const offer=collectorOffer(player,picked);
  const owned=new Set(player.collectorAlbum);
  const selected=new Map(offer.rows.map(r=>[r.index,r]));
  const all=cards.map((_,i)=>i);
  useEffect(()=>{
    const back=e=>{if(e.key==="Escape")onBack()};
    window.addEventListener("keydown",back);
    return ()=>window.removeEventListener("keydown",back);
  },[onBack]);
  function toggle(i){
    const pos=CARD_TYPES.findIndex(c=>c.id===cards[i].typeId);
    if(pos>=0)show(Math.floor(pos/perPage));
    pick(selected.has(i)?picked.filter(n=>n!==i):[...picked,i]);
    AudioEngine.paperNote?.(i%4);
  }
  return <section className="collector" aria-label="Raccoglitore del Bambino">
    <header><h2>Il raccoglitore</h2><span>Serie　{owned.size} / {CARD_TYPES.length}</span>
      <button onClick={onBack}>Indietro ×</button></header>
    <div className="binder">
      <div className="sleeves">
        <nav><button disabled={!page} onClick={()=>show(page-1)} aria-label="Pagina precedente">◀</button>
          <span>PAGINA　{page+1} / {pages}</span>
          <button disabled={page===pages-1} onClick={()=>show(page+1)} aria-label="Pagina successiva">▶</button></nav>
        <div className="slots" key={page}>
          {CARD_TYPES.slice(page*perPage,(page+1)*perPage).map((card,i)=>{
            const held=owned.has(card.id);
            const copies=offer.rows.filter(r=>r.card.typeId===card.id);
            return <div key={card.id} className="sleeve" data-selected={!!copies.length}>
              {held||copies.length ? <TicketThumb card={card} width="91%" used/> :
                <div><small>N° {String(page*perPage+i+1).padStart(2,"0")}</small>{card.name}</div>}
              {copies.length>0&&<b>{held?"Doppione"+(copies.length>1?" ×"+copies.length:""):copies.length>1?"Nuovo + "+(copies.length-1)+" dopp.":"Nuovo"}</b>}
            </div>;
          })}
        </div>
      </div>
      <div className="spine" aria-hidden>{[1,2,3,4,5].map(i=><i key={i}/>)}</div>
      <section className="stubs">
        <header><h3>I tuoi usati</h3>{cards.length>0&&<button onClick={()=>pick(picked.length===all.length?[]:all)}>{picked.length===all.length?"Deseleziona":"Tutti"}</button>}</header>
        <p>Un doppione vale un quinto, minimo 1 €. Ogni serie nuova ha il 10% di probabilità di valere il triplo.</p>
        <div className="stubs-list">
          {!cards.length&&<p>Non hai biglietti usati. Torna dopo averne grattato uno.</p>}
          {cards.map((c,i)=>{
            const row=selected.get(i) || collectorQuote({...player,collectorAlbum:offer.album},[c]).rows[0];
            return <button key={i} aria-pressed={selected.has(i)} onClick={()=>toggle(i)}>
              <i>{selected.has(i)?"✓":"+"}</i><span>{c.name}<small>{c.isWinner?"Vincente · ":""}{row.duplicate?"Doppione":"Serie nuova"}</small></span><b>€{row.price}</b>
            </button>;
          })}
        </div>
        <button className="sell" disabled={!picked.length} onClick={()=>onSell(picked)}>
          {picked.length?"Vendi ("+picked.length+") · €"+offer.total:"Scegli i biglietti"}</button>
      </section>
    </div>
  </section>;
}
