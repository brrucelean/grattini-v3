import {counterSignState,offerFactor,addsStamp} from "../utils/mania.js";
import {sideGroups} from "../utils/handSide.js";
import {nextGold,goldFactor} from "../utils/gold.js";
import {degradeNailObj} from "../utils/nail.js";
import {NAIL_INFO} from "../data/nails.js";
import {NailIcon,nailLabel,wornImplant} from "./shell/NailArt.jsx";
import {useLayoutEffect,useRef,useState} from "react";
import "./Mania.css";

// Lettere incise come su una matrice da stampa. Il titolo accessibile
// resta testo italiano anche in assenza del carattere di gioco.
const type={
  G:[42,"M40 3L35 17 20 10 13 16V46L20 52 26 49V35L19 32 28 24 41 28 37 34V51L19 62 2 52V17L22 1 32 6Z M20 13L23 14 19 44 17 45Z"],
  r:[29,"M0 25L9 16 15 22 22 15 29 21 22 30 16 26 14 29V51L20 55 11 62 2 55 4 51V28Z"],
  a:[32,"M3 22L14 15 30 21 27 26V50L32 54 24 62 18 57 9 62 1 55V34L15 27 17 28V25L9 22 5 26Z M11 34V51L15 54 17 52V32L15 31Z"],
  t:[22,"M2 14L14 4V19H22L18 26H14V49L20 54 11 62 2 55 4 51V26H0L2 19H4V16Z"],
  M:[53,"M1 9L11 1 19 8 28 1 36 8 45 1 53 8 50 13V50L53 54 45 62 35 55 39 51V15L35 11 32 14V47L26 54 20 48 22 43V15L18 11 15 14V50L18 55 10 62 1 56 5 50V14Z"],
  n:[33,"M0 24L9 16 14 21 23 15 32 22 29 27V50L33 55 25 62 17 56 19 51V29L15 25 13 27V50L16 55 9 62 1 56 3 51V28Z"],
  i:[19,"M2 8L10 1 17 8 10 15Z M0 24L9 17 17 23 14 28V50L19 55 11 62 2 56 4 51V28Z"],
};
function Masthead(){
  let x=0;
  return <h1 id="mania-title" aria-label="GrattaMania">
    <svg viewBox="0 0 371 67" aria-hidden="true">
      {Array.from("GrattaMania",(letter,i)=>{
        const [width,d]=type[letter],left=x;
        x+=width+2;
        return <path key={i} d={d} transform={"translate("+left+" 0)"} fillRule="evenodd" fill={i<6?"#fff1c8":"#ff4451"}/>;
      })}
    </svg>
  </h1>;
}

function Seal(){
  return <svg className="mania-seal" viewBox="0 0 132 144" aria-hidden="true">
    <g transform="translate(66 68)" fill="#f3b859">
      {Array.from({length:24},(_,i)=><path key={i} transform={"rotate("+15*i+")"} d={i%2?"M-2 -43L0 -56 2 -43Z":"M-3 -42L0 -65 3 -42Z"}/>)}
      <circle r="42" stroke="#f4cb80" strokeWidth="2" fill="#260715"/>
      <circle r="38" stroke="#fb4659" strokeWidth="6" strokeDasharray="5 4" fill="none"/>
      <path d="M0 -47C-7 -26 -35 -21 -34 4S-9 29 -3 13L-7 29 -17 34H17L7 29 3 13C10 29 34 27 34 4S7 -26 0 -47Z" fill="#d41d39" stroke="#3d0618" strokeWidth="3"/>
      <path d="M-30 1Q0 -30 30 1Q0 33 -30 1Z" stroke="#24091a" strokeWidth="4" fill="#fff3be"/>
      <g className="mania-iris">
        <circle cy="1" r="13" fill="#270b20"/><circle cy="1" r="10" fill="#ea2e37"/>
        <path d="M0 -10L5 1 0 12 -5 1Z" fill="#0c0814"/><circle cx="-5" cy="-4" r="3" fill="#fffde3"/>
      </g>
      <path d="M-22 -8L-11 -24 -8 -20Z" fill="#ffb38b"/>
      <path d="M0 44C-2 53 -8 57 -8 62A8 8 0 0 0 8 62C8 57 2 53 0 44Z" fill="#ff3249"/>
      <path d="M-4 60L-3 65" stroke="#ffd0ae" strokeWidth="2"/>
    </g>
  </svg>;
}

const names=["Pollice","Indice","Medio","Anulare","Mignolo"];
const stateName=n=>NAIL_INFO[n]?.label||n;
function options(player){
  return sideGroups(player.nails).flatMap(({key,items})=>items.map((idx,j)=>({
    idx,after:counterSignState(player,idx),
    name:key==="piede"?"Alluce":names[j]+" "+(key==="dx"?"destro":"sinistro")
  })));
}
function Impact({player,active,hits}){
  const nail=player.nails[active.idx],mod=wornImplant(nail);
  // Come nella chiusura del biglietto, l'ultimo uso dell'impianto
  // si consuma prima del danno. L'usura delle caselle non è prevedibile.
  const ends=mod&&nail.implantUses===1;
  const before=ends?{...nail,state:mod.onExhaust||"morta",implant:null,implantUses:0}:nail;
  const after=before.state==="morta"?before:degradeNailObj(before,hits);
  const lost=after.state==="morta";
  const fatal=lost&&player.nails.filter(n=>n.state!=="morta").length===1;
  const saved=(nail.cremaHP||0)-(after.cremaHP||0)+(nail.smalto||0)-(after.smalto||0);
  const result=lost?(fatal?"Perdi la partita":"Perdi l’unghia"):
    saved?"Protezione −"+saved:mod&&!ends&&after.state===nail.state?"Impianto attivo":null;
  return <div className="cf-warning" data-fatal={lost} id="mania-impact">
    <NailIcon nail={nail} size={44}/>
    <div><small>{active.name} · {ends?"ultimo uso":"se usi questo dito"}</small>
      <strong>{nailLabel(nail)} → {nailLabel(after)}{result?" · "+result:""}</strong>
    </div>
    <span>Previsione senza<br/>usura delle caselle</span>
  </div>;
}
function Stamp({player}){
  if(!addsStamp(player))return <>Tessera già piena</>;
  const stamps=(player.goldStamps||0)+1;
  return <>{stamps===3?"Terzo timbro · attivi Oro ×"+nextGold(player):"+1 timbro d’oro · arrivi a "+stamps+"/3"}</>;
}
function InkReceipt({player,step,active,other,hits,damage,back,confirm}){
  const doubled=!!other;
  const factor=offerFactor(step,doubled);
  return <section className="cf-slip">
    <h2 id="mania-offer">Confermi il patto ×{factor}?</h2>
    <div className="ink-proof">
      <svg viewBox="0 0 96 114" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.6">
        {[0,1,2,3,4,5,6].map(i=><path key={i} transform={"translate(48 46) scale("+(1-i*.125)+")"}
          d="M-41 11C-47 -61 51 -60 41 13Q39 35 45 39M-40 20Q-39 37 -45 39M-23 45Q6 21 3 2Q2 -6 -3 -3" strokeDasharray={i%2?"43 3 58 2":"23 1 36 2"}/>)}
        <path d="M48 43Q49 82 20 99M53 51Q52 87 27 103M58 56Q56 90 34 106M62 64Q61 92 42 108M66 70Q66 95 50 108M70 77Q70 96 59 105M75 85L69 100"/>
      </svg>
      <div><small>PROSSIMO BIGLIETTO · SOLO PATTO</small><strong>Se vinci €10, diventano €{10*factor}</strong>
        {other&&<div>Subito · {other.name} da {stateName(player.nails[other.idx].state)} a {stateName(other.after)}. <Stamp player={player}/></div>}
        <div>Alla fine · {damage} al dito che gratta, anche se perdi.</div>
      </div>
    </div>
    <Impact player={player} active={active} hits={hits}/>
    <p className="mania-tool">L’impronta è una prova. Paghi solo se confermi.</p>
    <footer><button type="button" onClick={back}>Indietro</button>
      <button className="cf-confirm" type="button" onClick={confirm}>Confermo ×{factor}</button></footer>
  </section>;
}
function Signature({player,step,candidates,back,sign,damage}){
  const [picked,select]=useState(null);
  const chosen=candidates.find(d=>d.idx===picked);
  const factor=offerFactor(step,true);
  return <section className="cf-slip">
    <h2 id="mania-offer">Quale altra unghia vuoi indebolire?</h2>
    <p>Alla firma perde uno stato. Il dito che gratta subisce {damage} alla fine.</p>
    <div className="cf-fingers" role="group" aria-label="Scegli un altro dito">
      {candidates.map(d=><button type="button" key={d.idx} aria-pressed={picked===d.idx} onClick={()=>select(d.idx)}>
        <NailIcon nail={player.nails[d.idx]} size={39}/>
        <span>{d.name}<small>{stateName(player.nails[d.idx].state)} → {stateName(d.after)}</small></span>
      </button>)}
    </div>
    <div className="cf-cost" aria-live="polite">{chosen?
      <><b>{chosen.name} · {stateName(player.nails[picked].state)} → {stateName(chosen.after)}</b> solo se confermi</>:
      "Scegli un dito. Finora non hai pagato nulla."}</div>
    <footer><button type="button" onClick={back}>Indietro</button>
      <button className="cf-confirm" type="button" disabled={!chosen} onClick={()=>sign(picked)}>Lascia l’impronta ×{factor} · <Stamp player={player}/></button>
    </footer>
  </section>;
}
export function Mania({player,step,accept,decline}){
  const dialog=useRef(null),title=useRef(null),done=useRef(false);
  const [proof,preview]=useState(undefined); // null = firma semplice, numero = altro dito
  const [second,showSecond]=useState(false);
  const hits=step+1,damage=hits+(hits===1?" danno":" danni");
  const digits=options(player),active=digits.find(d=>d.idx===player.activeNail);
  const candidates=digits.filter(d=>d.after);
  const gold=goldFactor(player);
  useLayoutEffect(()=>{
    const box=dialog.current;
    done.current=false;
    box.showModal();
    return ()=>box.close();
  },[step]);
  useLayoutEffect(()=>{title.current.focus({preventScroll:true});dialog.current.scrollTop=0},[second,step,proof]);
  const choose=fn=>{
    if(done.current)return;
    done.current=true;
    fn();
  };
  const cancel=()=>proof!==undefined?preview(undefined):second?showSecond(false):choose(decline);
  return <dialog ref={dialog} className="mania-contract" aria-modal="true" aria-labelledby="mania-title"
    aria-describedby={second&&proof===undefined?"mania-offer":"mania-offer mania-impact"} onCancel={e=>{e.preventDefault();cancel()}}
    onKeyDown={e=>{e.stopPropagation();if(e.repeat)e.preventDefault()}}>
    <div className="mania-print">
      <header ref={title} tabIndex={-1}>
        <Seal/><Masthead/><span className="mania-press">{second?"Controfirma":(step===0?"Febbre piena · ":"")+"Patto "+hits+" di 3"}</span>
      </header>
      {proof!==undefined?<InkReceipt player={player} active={active} other={candidates.find(d=>d.idx===proof)}
        step={step} damage={damage} hits={hits} back={cancel} confirm={()=>choose(()=>accept(proof))}/>:
        second?<Signature player={player} step={step} candidates={candidates} damage={damage}
        back={cancel} sign={preview}/>:<>
        <h2 id="mania-offer">Quanto rischi sul prossimo biglietto?</h2>
        <p>Se non vinci, non incassi nulla e paghi comunque i danni.</p>
        <div className="mania-pair">
          <button type="button" className="mania-sign" onClick={()=>preview(null)}>
            <strong><em>Premio</em> ×{offerFactor(step)}</strong>
            <span>{damage} al dito che gratta</span>
            <small>A fine biglietto</small>
            <b>Lascia l’impronta</b>
          </button>
          <button type="button" className="cf-open" disabled={!candidates.length} onClick={()=>showSecond(true)}>
            <strong><em>Premio</em> ×{offerFactor(step,true)}</strong>
            {candidates.length?<><span>{damage} a fine biglietto<br/>e −1 stato a un altro dito subito</span>
              <small><Stamp player={player}/></small></>:<span>Serve un’unghia sana, graffiata o sanguinante senza protezioni né impianti.</span>}
            <b>{candidates.length?"Scegli l’altro dito →":"Controfirma non disponibile"}</b>
          </button>
        </div>
        <Impact player={player} active={active} hits={hits}/>
        <p className="mania-tool">Il grattatore evita l’usura delle caselle. Il danno del patto resta.{gold>1?" Oro ×"+gold+" resta attivo.":""}</p>
        <footer><button className="mania-stop" type="button" onClick={()=>choose(decline)}>Mi fermo</button>
          <span>Tieni i soldi e non subisci danni.<br/>Febbre e serie tornano a zero.</span></footer>
      </>}
    </div>
  </dialog>
}
