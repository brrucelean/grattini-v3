import {useEffect, useState} from "react";
import {Booth} from "./Booth.jsx";
import {lineFor} from "./ledger.js";
import {AudioEngine} from "../../audio.js";
import {VolumeControl} from "../shell/VolumeControl.jsx";
import {useReducedMotion} from "../../hooks/useReducedMotion.js";
import "./broker.css";

function Printer({jam}) {
  return <div className="bk-printer" aria-hidden><i/>OLIVETTA · 97<span>{jam?"INCEPPATA":"IN LINEA"}</span><b/></div>;
}
const line="«I soldi li può tenere in tasca. Le mani, invece, le voglio vedere.»";
function Entrance({startCombat, furyTurn}) {
  const [focus,setFocus]=useState(0);
  const [rules,setRules]=useState(false);
  const [letters,setLetters]=useState(0);
  const calm=useReducedMotion();
  useEffect(()=>{
    const tick=setTimeout(()=>AudioEngine.brokerFeed(),440);
    let timer;
    if(!calm)timer=setInterval(()=>setLetters(n=>{
      if(n>=line.length)clearInterval(timer);
      return n+1;
    }),33);
    return ()=>{clearInterval(timer);clearTimeout(tick)};
  },[calm]);
  const look=n=>({onFocus:()=>setFocus(n),onBlur:()=>setFocus(0),onPointerEnter:()=>setFocus(n),onPointerLeave:()=>setFocus(0)});
  return <section className="bk-intro">
    <Booth focus={focus} speaking={!calm&&!rules&&letters<line.length}/>
    <div className="bk-sound"><VolumeControl compact/></div>
    <div className="bk-machine"><Printer/><div className="bk-stub">N° 0001　•　23.59</div></div>
    <div className="bk-copy">
      <div className="bk-over"><i/> SPORTELLO 01　/　FUORI ORARIO</div>
      <h1>Il Broker</h1>
      {rules?<div className="bk-rules">
        <p>Leggi le tre mosse sullo scontrino. Dopo ogni grattata il Broker esegue una riga, in ordine.</p>
        <p><b>Botta</b> toglie vita. <b>Parata</b> difende dal colpo di quella riga. Con <b>Premio</b> accumuli il bottino da incassare se vinci.</p>
        <p>Dal turno {furyTurn} i colpi diventano più forti e il Broker smette di curarsi.</p>
      </div>:<blockquote aria-label={line} onClick={()=>setLetters(line.length)}><span aria-hidden>{calm?line:line.slice(0,letters)}</span></blockquote>}
      <button {...look(1)} className="bk-sign" onClick={startCombat}><span>Appoggia le mani</span> <span>▶</span></button>
      <button {...look(2)} className="bk-question" aria-expanded={rules} onClick={()=>setRules(!rules)}>{rules?"Torna al dialogo":"Come funziona il duello?"}</button>
    </div>
  </section>;
}
export function BrokerStage({phase,turn,enemyHp,enemyMaxHp,enemyShield,enemyPlan,activeEx,terms,receipt,hit,
  startCombat,nextTurn,grid,tools,loot,log,busy,furyTurn,toolName}) {
  const [drawer,setDrawer]=useState(false);
  const [jam,setJam]=useState(false);
  const speed=terms.fury?1.7:1;
  const intro=phase==="intro";
  useEffect(()=>{
    if(intro)return;
    const ticks=[0,190,380].map(t=>setTimeout(()=>AudioEngine.brokerFeed(speed),t/speed));
    return ()=>ticks.forEach(clearTimeout);
  },[intro,turn,speed]);
  useEffect(()=>{
    if(!receipt.jam){setJam(false);return;}
    setJam(true);
    const id=setTimeout(()=>setJam(false),850);
    return ()=>clearTimeout(id);
  },[receipt.jam]);
  useEffect(()=>{
    const close=e=>{if(e.key==="Escape")setDrawer(false)};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[]);
  if(intro)return <Entrance startCombat={startCombat} furyTurn={furyTurn}/>;
  const end=phase==="turnEnd", win=phase==="win";
  const move=enemyPlan[activeEx];
  const attack=move?.category==="COMBATTIMENTO";
  const label=end?"Turno chiuso":win?"Conto saldato":busy?"In corso…":'Gratta la '+(activeEx+1)+'ª carta';
  let shieldLeft=terms.firstShield;
  return <div className={"bk-round"+(terms.fury?" fury":"")+(win?" settled":"")} style={{"--feed":(540/speed)+"ms"}}>
    <section className="bk-left">
      <Booth hit={hit}/>
      <div className="bk-status">
        <div><strong>Il Broker</strong><span>Scudo {enemyShield}</span><b>Vita {enemyHp}/{enemyMaxHp}</b></div>
        <div className="bk-health"><i style={{width:(100*enemyHp/enemyMaxHp)+"%"}}/></div>
      </div>
      <div className={"bk-audit"+(jam?" jam":"")}>
        <Printer jam={jam}/>
        <div className="bk-roll">
          <div className="bk-slip" key={turn}>
            <header>ORDINI DI ESECUZIONE <span>N° {String(turn).padStart(3,"0")}</span></header>
            {enemyPlan.map((card,i)=>{
              const done=end||win||i<activeEx;
              const voided=win&&i>=activeEx&&receipt.rows[i]!=="Parata perfetta";
              const effect=receipt.rows[i]||lineFor(card,{...terms,firstShield:shieldLeft});
              if(!done&&effect==="Colpo protetto")shieldLeft=false;
              return <div key={i} className={'bk-order'+(done?' done':i===activeEx?' now':'')+(receipt.loss[i]?' loss':'')}>
                <i>{voided?"–":done?"✓":i===activeEx?"▶":"0"+(i+1)}</i><b>{card.name}</b><span>{voided?'Annullato':receipt.loss[i]?'−€'+receipt.loss[i]:effect}</span>
              </div>;
            })}
            <footer><i/> RIC. 097　•　23.59</footer>
          </div>
        </div>
      </div>
    </section>
    <section className="bk-desk">
      <header><div><small>{terms.fury?"FURIA +"+terms.fury:"FURIA AL TURNO "+furyTurn}</small>Turno {String(turn).padStart(2,"0")}</div>
        <div className="bk-cash"><small>BOTTINO</small>€{loot}</div></header>
      <div className="bk-action"><b>{label}</b>
        {end?<button className="bk-next" onClick={()=>{setDrawer(false);nextTurn()}}>Prossimo turno　▶</button>:
        <span>{win?"":busy?move?.name:attack?"Puoi difenderti con Parata.":"Hai spazio per Botta o Premio."}</span>}</div>
      {grid}
      <footer><div aria-live="polite">{log.slice(-2).map((l,i)=><div key={i}>{l}</div>)}{!log.length&&"Scegli 3 carte su 9. Il Broker risponde dopo ogni grattata."}</div>
        <button className="bk-tab" aria-expanded={drawer&&!win} disabled={win} onClick={()=>setDrawer(!drawer)}>{drawer&&!win?"Chiudi ×":toolName||"Attrezzi e registro"}</button></footer>
      {drawer&&!win&&<aside className="st-rail bk-drawer">{tools}</aside>}
    </section>
  </div>;
}
