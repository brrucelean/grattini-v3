import {useEffect,useState} from "react";
import {CARD_TYPES} from "../../data/cards.js";
import {TicketThumb} from "../TicketThumb.jsx";
import {AudioEngine} from "../../audio.js";

const notes = {
  fortunaFlash:"Tratto preciso", setteEMezzo:"Sfida il banco", portaFortuna:"Il gatto di passaggio",
  fintoMilionario:"3 verifiche UV", puzzle:"Pezzo gemello", boccaDrago:"Denti d’oro", miliardario:"Rischio STOP",
  tredici:"Somma esatta", maledetto:"Patto di sangue", ruota:"Ferma i rulli", labirinto:"Passaggio segreto",
  grattaCombina:"Scambio", mappaTesor0:"Caccia al tesoro", doppioOnulla:"Mano ferma",
  mahjong:"Tessere gemelle", jackpotMix:"Grattatore in dotazione", turistaPerSempre:"Passaporto",
};

export function TicketLab({Game}) {
  const [id,select]=useState(null);
  const [n,reset]=useState(0);
  const back=()=>select(null);
  useEffect(()=>{
    document.title="Grattini · Banco di prova";
    const esc=e=>{if(e.key==="Escape") back()};
    window.addEventListener("keydown",esc);
    return ()=>window.removeEventListener("keydown",esc);
  },[]);
  const button={font:"16px Tiny5",background:"#132c2c",color:"#ffdc76",cursor:"pointer",border:"1px solid #d6b055",padding:"5px 12px"};
  if(id) return <><Game key={n} labTicket={id} backToLab={back}/>
    <div style={{position:"fixed",top:1,left:"50%",transform:"translateX(-50%)",zIndex:99999}}>
      <button style={button} onClick={back}>Banco · Esc</button><button style={button} onClick={()=>reset(x=>x+1)}>Riprova</button>
    </div></>;
  return <main className="lab97">
    <style>{`
      .lab97{width:100%;height:100dvh;overflow:auto;background:repeating-linear-gradient(#0000 0 3px,#0002 3px 4px),radial-gradient(ellipse at 38% 30%,#194c42,#061e22 80%);padding:3vh 4vw;font:18px Tiny5;color:#ffefc5}
      .lab97 header{display:flex;align-items:center;justify-content:space-between;border-block:3px double #c89843;padding:1vh 0;margin-bottom:2vh;gap:14px}
      .lab97 strong{font-size:clamp(28px,3vw,54px);color:#ffd05c}
      .lab97 section{display:grid;grid-template-columns:repeat(6,1fr);gap:2vh 1.5vw}
      .lab97 section>button{cursor:pointer;background:transparent;border:none;font:inherit;color:inherit;padding:0;display:grid;gap:5px;justify-items:center;align-content:center;transition:transform .15s}
      .lab97 section>button:is(:hover,:focus-visible){transform:translateY(-4px);color:#ffcd38}
      .lab97 aside{display:grid;place-content:center;text-align:center;border:2px dashed #e0b95588;line-height:1.35;color:#e0b955}
    `}</style>
    <header><strong>Banco di prova</strong><span>RICEVITORIA 097 · SERIE ’97</span><span>Ogni prova riparte con 5 unghie sane e €100.</span></header>
    <section>{CARD_TYPES.map(c=><button key={c.id} data-try={c.id} aria-label={c.name} onClick={()=>{AudioEngine.init();select(c.id)}}>
      <TicketThumb card={c} width="min(13.5vw, 29vh)"/>{notes[c.id]}</button>)}
      <aside>17 BIGLIETTI<br/>PROVA LIBERA<br/>Esc per tornare</aside>
    </section>
  </main>;
}
