import "./lab.css";
import {useEffect,useState} from "react";
import {CARD_TYPES} from "../../data/cards.js";
import {TicketThumb} from "../TicketThumb.jsx";
import {AudioEngine} from "../../audio.js";

const notes = {
  fortunaFlash:"Tratto preciso", setteEMezzo:"Sfida il banco", portaFortuna:"Gatto di passaggio",
  fintoMilionario:"3 verifiche UV", puzzle:"Pezzo gemello", boccaDrago:"Denti d’oro", miliardario:"Rischio STOP",
  tredici:"Rosso o nero", maledetto:"Patto di sangue", ruota:"Rullo di riserva", labirinto:"Passaggio segreto",
  grattaCombina:"Scambio", mappaTesor0:"Caccia al tesoro", doppioOnulla:"Mano ferma",
  mahjong:"Alta o bassa", jackpotMix:"Turno di notte", turistaPerSempre:"Passaporto",
};

export function TicketLab({Game,onExit}) {
  const [id,select]=useState(null);
  const [n,reset]=useState(0);
  const back=()=>id?select(null):onExit?.();
  useEffect(()=>{
    document.title="Grattini · Banco di prova";
    const esc=e=>{if(e.key==="Escape" && !document.querySelector('[aria-modal="true"]')) back()};
    window.addEventListener("keydown",esc);
    return ()=>window.removeEventListener("keydown",esc);
  },[id,onExit]);
  const open=key=>{ AudioEngine.init(); select(key); };
  if(id) return <><Game key={n} labTicket={id} backToLab={back}/>
    <nav className="lab-controls" aria-label="Banco di prova">
      <button onClick={back}>Banco · Esc</button><button onClick={()=>reset(x=>x+1)}>Riprova</button>
    </nav></>;
  return <main className="lab97">
    <header>
      <span className="lab-sign" aria-hidden="true">T</span>
      <div><small>Tabacchi clandestini</small><h1>Banco di prova</h1></div>
      {onExit?<button className="lab-stamp" onClick={onExit}>◀ MENU</button>:<div className="lab-stamp">PROVA</div>}
      <div className="lab-note">Ogni prova parte con 5 unghie sane e €100.<br/>Salvataggi separati · Esc per uscire.</div>
    </header>
    <section aria-label="Biglietti">
      {CARD_TYPES.map((c,i)=><button key={c.id} data-try={c.id} data-fresh={["jackpotMix","ruota","mahjong","tredici"].includes(c.id)} aria-label={c.name} onClick={()=>open(c.id)}>
        <TicketThumb card={c} width="100%"/>
        <span className="lab-strip"><b>{String(i+1).padStart(2,"0")}</b>{notes[c.id]}</span>
      </button>)}
      <button className="lab-draw" onClick={()=>open(CARD_TYPES[Math.floor(Math.random()*CARD_TYPES.length)].id)}>
        <span aria-hidden="true"><b>?</b></span>
        <span className="lab-strip"><b>★</b>Pesca a caso</span>
      </button>
    </section>
  </main>;
}
