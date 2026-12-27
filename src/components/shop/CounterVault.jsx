import {useLayoutEffect,useRef,useState} from "react";
import {Asset} from "../Asset.jsx";
import {KBtn} from "../kit/Kit.jsx";
import {fmtMoney} from "../../utils/money.js";
import {availableCash,entrance,pawnable,pawnQuote} from "../../utils/counter.js";
import {BIOMES} from "../../data/biomes.js";
import {AudioEngine} from "../../audio.js";
import "./counterVault.css";

const eur=n=>"€"+fmtMoney(n);

function Envelope({closed,target,boss,onTear}){
  const [offset,setOffset]=useState(0);
  const drag=useRef(null);
  const stop=()=>{drag.current=null;setOffset(0)};
  return <div className="cv-letter" data-closed={closed} style={{"--tear":offset}}>
    <div className="cv-note"><span>SOGLIA</span><strong>{eur(target)}</strong><span>{boss}</span></div>
    <div className="cv-fold"/><div className="cv-seal" aria-hidden="true">♣</div>
    {closed?<button type="button" className="cv-strip" aria-label="Strappa il sigillo per liberare i soldi"
      onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientX}}
      onPointerMove={e=>{if(drag.current==null)return;const d=Math.max(0,Math.min(1,(e.clientX-drag.current)/e.currentTarget.getBoundingClientRect().width));
        if(Math.floor(d*12)!==Math.floor(offset*12))AudioEngine.scratch(d);
        setOffset(d);if(d>.78){stop();onTear()}}}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onClick={e=>{if(!e.detail)onTear()}}>
      <span>TRASCINA PER STRAPPARE &nbsp; ► ► ►</span></button>:<div className="cv-open">DA SIGILLARE</div>}
    <div className="cv-address">{boss} <b>{eur(target)}</b></div>
  </div>;
}

export function CounterVault({player:p,zone,reason,onAction,close}){
  const dialog=useRef(null);
  const [index,select]=useState(0);
  const [message,say]=useState(reason);
  const [confirm,ask]=useState(null);
  const sealed=!!p.sealedFor, target=entrance(zone);
  const options=pawnable(p);
  const held=p.pledge;
  const spent=p.pawnZone===zone;
  const relic=held?.relic||options[index]||options[0];
  const quote=held||pawnQuote(relic);
  const free=availableCash(p);
  const last=p.forfeited?.at(-1);
  useLayoutEffect(()=>{
    const d=dialog.current;
    d.showModal();
    return ()=>d.close();
  },[]);
  const act=(type,id)=>{
    const msg=onAction(type,id);
    if(msg){say(msg);ask(null);select(0)}
  };
  return <dialog ref={dialog} className="cv-vault" aria-labelledby="cv-title" aria-modal="true"
    onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();close()}}>
    <header><div><small>RICEVITORIA &nbsp; / &nbsp; SPORTELLO 0{zone+1}</small><h2 id="cv-title">Busta e pegni</h2></div>
      <div className="cv-total"><small>Saldo</small>{eur(p.money)}</div>
      <div className="cv-total"><small>Disponibili al banco</small>{eur(free)}</div>
      <KBtn kind="plain" size="small" onClick={close}>Chiudi</KBtn>
    </header>
    <div className="cv-grid">
      <section>
        <h3>La busta del boss</h3>
        <Envelope boss={BIOMES[zone].boss} target={target} closed={sealed} onTear={()=>act("open")}/>
        <p>{sealed?"La busta blocca le spese al banco. Se un furto o una perdita ti porta sotto la soglia, il sigillo si rompe.":"Metti da parte la soglia per il boss. Puoi riaprire la busta quando vuoi dal tabaccaio."}</p>
        <footer>{sealed?<KBtn size="small" kind="dark" onClick={()=>act("open")}>Rompi il sigillo</KBtn>:
          <KBtn size="small" disabled={p.money<target} onClick={()=>act("seal")}>{p.money<target?"Mancano "+eur(target-p.money):"Sigilla "+eur(target)}</KBtn>}</footer>
      </section>
      <section className="cv-pawn">
        <h3>Banco dei pegni</h3>
        <div className="cv-velvet" data-held={!!held}>
          {held||(!spent&&options.length)?<>
            <div className="cv-pieces">{(held?[held.relic]:options).map((r,i)=>
              <button type="button" key={r.id} aria-label={r.name} aria-pressed={r===relic} onClick={()=>{select(i);ask(null);say("")}}>
                <Asset id={"item-"+r.id} size={62} emoji={r.emoji}/></button>)}</div>
            <b>{relic.name}</b>
            <span>{held?"Effetto sospeso. ":""}{relic.desc}</span></>:<>
            <Asset id="item-cornetto" size={62}/><b>{spent?"Ricevuta chiusa":"Nessuna reliquia"}</b>
            <span>{spent?"Un pegno per quartiere.":"Porta qui una reliquia da collezione."}</span></>}
        </div>
        {held?<><p>Riscatta prima di affrontare il boss. Se entri nel duello, la reliquia resta in vetrina fino a fine partita.</p>
          <footer><KBtn size="small" disabled={free<held.due} onClick={()=>act("redeem")}>{free<held.due?(p.money>=held.due?"Apri prima la busta":"Mancano "+eur(held.due-free)):"Riscatta · "+eur(held.due)}</KBtn></footer></>:
         !spent&&relic?<><p>L’effetto si sospende. Riscatta per {eur(quote.due)} prima del duello col boss o perdi la reliquia. Un pegno per quartiere.</p>
          <footer>{confirm===relic.id?<><KBtn size="small" kind="dark" onClick={()=>ask(null)}>Annulla</KBtn><KBtn size="small" onClick={()=>act("pawn",relic.id)}>Conferma +{eur(quote.advance)}</KBtn></>:
          <KBtn size="small" onClick={()=>ask(relic.id)}>Impegna · +{eur(quote.advance)}</KBtn>}</footer></>:
         <p>Il tabaccaio anticipa €40 per una reliquia rara o €60 per una epica. Il riscatto costa €5 in più.</p>}
      </section>
    </div>
    <div className="cv-status" role="status">{message||(last?"In vetrina · "+p.forfeited.map(r=>r.name).join(" · "):"Il sigillo vale solo per gli acquisti e la slot. Quando affronti il boss la busta si apre.")}</div>
  </dialog>
}
