import "./lab.css";
import {useEffect,useState} from "react";
import {readTicketCollection} from "../../utils/ticketCollection.js";
import {CARD_TYPES} from "../../data/cards.js";
import {TicketThumb} from "../TicketThumb.jsx";
import {AudioEngine} from "../../audio.js";

const notes = {
  fortunaFlash:"Tratto preciso", setteEMezzo:"Sfida il banco", portaFortuna:"Gatto nero",
  fintoMilionario:"3 verifiche UV", puzzle:"Pezzo gemello", boccaDrago:"Denti d’oro", miliardario:"Rischio STOP",
  tredici:"Rosso o nero", maledetto:"Patto", ruota:"Rischia il tris", labirinto:"Via segreta",
  grattaCombina:"Scambio", mappaTesor0:"Tesoro", doppioOnulla:"Mano ferma",
  mahjong:"Alta o bassa", jackpotMix:"Turno notte", turistaPerSempre:"Passaporto",
};

function TicketBack(){
  return <span className="lab-back" aria-hidden="true">
    <svg viewBox="0 0 48 52" fill="none" stroke="currentColor" strokeWidth="4">
      <path d="M12 24V15a12 12 0 0 1 24 0v9"/>
      <rect x="5" y="21" width="38" height="28" rx="4" fill="currentColor"/>
      <path d="M24 32v7" stroke="#101431" strokeLinecap="round"/>
    </svg>
  </span>;
}

export function TicketLab({Game,onExit}) {
  const [available]=useState(readTicketCollection);
  const [id,select]=useState(null);
  const [n,reset]=useState(0);
  const back=()=>id?select(null):onExit?.();
  useEffect(()=>{
    document.title="Grattini · Banco di prova";
    const esc=e=>{if(e.key==="Escape" && !document.querySelector('[aria-modal="true"]')) back()};
    window.addEventListener("keydown",esc);
    return ()=>window.removeEventListener("keydown",esc);
  },[id,onExit]);
  const open=key=>{if(available.includes(key)){AudioEngine.init();select(key)}};
  if(id) return <><Game key={n} labTicket={id} backToLab={back}/>
    <nav className="lab-controls" aria-label="Banco di prova">
      <button onClick={back}>Banco · Esc</button><button onClick={()=>reset(x=>x+1)}>Riprova</button>
    </nav></>;
  return <main className="lab97">
    <header>
      <div><small>Tabacchi clandestini</small><h1>Banco di prova</h1></div>
      <strong className="lab-count">{available.length} / {CARD_TYPES.length}</strong>
      <div className="lab-note">{available.length?"Ogni prova parte con 5 unghie sane e €100.":"Nessun biglietto ancora."}<br/>Le prove non modificano la partita.</div>
      {onExit&&<button className="lab-stamp" onClick={onExit}>◀ MENU</button>}
    </header>
    {!available.length?<div className="lab-empty">
      <div className="lab-stack" aria-hidden="true"><TicketBack/><TicketBack/><TicketBack/></div>
      <h2>Il primo te lo offre Carmelo</h2>
      <p>Apri un biglietto da Carmelo, compralo o ricevilo in partita.<br/>Poi potrai rigiocarlo qui quando vuoi.</p>
      {onExit&&<button onClick={onExit}>Torna al menu</button>}
    </div>:<section aria-label="Biglietti">
      {CARD_TYPES.map((c,i)=>{
        const known=available.includes(c.id), serial=String(i+1).padStart(2,"0");
        return <button key={c.id} disabled={!known} data-try={known?c.id:undefined}
          aria-label={known?c.name:"Biglietto "+serial+" da scoprire"} onClick={()=>open(c.id)}>
          {known?<TicketThumb card={c} width="100%"/>:<TicketBack/>}
          <span className="lab-strip"><b>{serial}</b>{known?notes[c.id]:"Da scoprire"}</span>
        </button>
      })}
      <button className="lab-draw" onClick={()=>open(available[Math.floor(Math.random()*available.length)])}>
        <span aria-hidden="true"><b>?</b></span>
        <span className="lab-strip"><b>★</b>Pesca a caso</span>
      </button>
    </section>}
  </main>;
}
