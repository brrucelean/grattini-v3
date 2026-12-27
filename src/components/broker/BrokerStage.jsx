import {useEffect, useState} from "react";
import {PixelIcon,CATEGORY_ICON} from "../PixelIcon.jsx";
import {bossRule} from "../../utils/bossRules.js";
import {rooms, Room, Forecast, EntranceObject} from "./Rooms.jsx";
import {AudioEngine} from "../../audio.js";
import {VolumeControl} from "../shell/VolumeControl.jsx";
import {useReducedMotion} from "../../hooks/useReducedMotion.js";
import "./broker.css";
import "./rooms.css";

function Entrance({extraHp, startCombat, furyTurn, boss, name}) {
  const room=rooms[boss],line=room.voice;
  const [focus,setFocus]=useState(0);
  const [rules,setRules]=useState(false);
  const [letters,setLetters]=useState(0);
  const calm=useReducedMotion();
  useEffect(()=>{
    const tick=setTimeout(()=>AudioEngine.duelCue(boss),440);
    let timer;
    if(!calm)timer=setInterval(()=>setLetters(n=>{
      if(n>=line.length)clearInterval(timer);
      return n+1;
    }),33);
    return ()=>{clearInterval(timer);clearTimeout(tick)};
  },[calm,boss,line]);
  const look=n=>({onFocus:()=>setFocus(n),onBlur:()=>setFocus(0),onPointerEnter:()=>setFocus(n),onPointerLeave:()=>setFocus(0)});
  return <section className="bk-intro" data-room={boss}>
    <Room boss={boss} intro focus={focus} speaking={!calm&&!rules&&letters<line.length}/>
    <div className="bk-sound"><VolumeControl compact/></div>
    <EntranceObject boss={boss}/>
    <div className="bk-copy">
      <div className="bk-over"><i/> {room.location}　/　{room.time}</div>
      <h1>{name}</h1>
      {rules?<div className="bk-rules">
        <p>Leggi le mosse {room.plan}. A ogni grattata l’avversario risponde con la riga indicata. {boss==="napoletano"&&"Per annullare la quarta usa tre tipi diversi."}</p>
        <p><b>Attacco</b> toglie vita. <b>Parata</b> ferma il colpo se centri il verde. Nel rosso fallisce. Con <b>Premio</b> accumuli il bottino da incassare se vinci.</p>
        <p>Gioca 3 carte per turno. Le altre restano sul tavolo. Dopo la nona ne peschi 9 nuove. Dal turno {furyTurn} il rivale picchia più forte e smette di curarsi.</p>
      </div>:<blockquote aria-label={line} onClick={()=>setLetters(line.length)}><span aria-hidden>{calm?line:line.slice(0,letters)}</span></blockquote>}
      {!rules&&<div className="bk-law-intro">{extraHp>0 && <strong>Scoperto · +{extraHp} vita al Broker. </strong>}{bossRule(name,[],1,1,1)?.text}</div>}
      <button {...look(1)} className="bk-sign" onClick={startCombat}><span>{room.action}</span> <span>▶</span></button>
      <button {...look(2)} className="bk-question" aria-expanded={rules} onClick={()=>setRules(!rules)}>{rules?"Torna al dialogo":"Come funziona il duello?"}</button>
    </div>
  </section>;
}
export function BrokerStage({remaining,available,extraHp,rule,played,tear,cut,boss,name,phase,turn,enemyHp,enemyMaxHp,enemyShield,enemyPlan,activeEx,terms,receipt,hit,
  startCombat,nextTurn,grid,tools,loot,log,busy,furyTurn,toolName,alert}) {
  const [drawer,setDrawer]=useState(false);
  const [jam,setJam]=useState(false);
  const speed=terms.fury?1.7:1;
  const intro=phase==="intro";
  const [glance,lookAtCash]=useState(false);
  const theft=boss==="boss" && !intro && phase!=="turnEnd" && phase!=="win"
    && ["stealMoney","steal"].includes(enemyPlan?.[activeEx]?.effect);
  useEffect(()=>{
    lookAtCash(theft);
    if(!theft)return;
    const id=setTimeout(()=>lookAtCash(false),640);
    return ()=>clearTimeout(id);
  },[theft,activeEx,turn]);
  useEffect(()=>{
    if(intro)return;
    const ticks=(boss==="boss"?[0,205]:[0]).map(t=>setTimeout(()=>AudioEngine.duelCue(boss,speed),t/speed));
    return ()=>ticks.forEach(clearTimeout);
  },[intro,turn,speed,boss]);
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
  if(intro)return <Entrance extraHp={extraHp} name={name} boss={boss} startCombat={startCombat} furyTurn={furyTurn}/>;
  const end=phase==="turnEnd", win=phase==="win";
  const move=receipt.extraStopped&&activeEx===3 ? null : enemyPlan[activeEx];
  const attack=move?.category==="COMBATTIMENTO";
  const label=activeEx===3&&busy&&!end&&!win?(receipt.extraStopped?"Quarta annullata":"4ª senza parata"):end?"Turno chiuso":win?"Conto saldato":busy?"In corso…":'Gratta la '+(activeEx+1)+'ª carta';

  return <div data-room={boss} className={"bk-round"+(terms.fury?" fury":"")+(win?" settled":"")} style={{"--feed":(540/speed)+"ms"}}>
    <section className="bk-left">
      <Room focus={glance?"cash":0} {...{boss,hit,attack}} shield={enemyShield}/>
      <div className="bk-status">
        <div><strong>{name}</strong><span>Scudo {enemyShield}</span><b>Vita {enemyHp}/{enemyMaxHp}</b></div>
        <div className="bk-health"><i style={{width:(100*enemyHp/enemyMaxHp)+"%"}}/></div>
      </div>
      <Forecast {...{tear,boss,enemyPlan,activeEx,terms,receipt,turn,end,win,jam}}/>
    </section>
    <section className="bk-desk">
      <header><div><small>{terms.fury?"FURIA +"+terms.fury:"FURIA AL TURNO "+furyTurn}</small>Turno {String(turn).padStart(2,"0")}</div>
        {cut}
        <div className="bk-cash"><small>BOTTINO</small>€{loot}</div></header>
      <div className="bk-action">{alert||<><b>{label}</b>
        {end?<button className="bk-next" onClick={()=>{setDrawer(false);nextTurn()}}>{remaining?"Prossimo turno":"Pesca 9 carte"}　▶</button>:
        <span>{win?"":busy?move?.name:attack?(available.has("DIFESA")?"Puoi parare il colpo.":"Parate esaurite."):available.has("COMBATTIMENTO")?"Puoi attaccare.":available.has("DENARO")?"Puoi prendere un premio.":"Restano solo parate."}</span>}</>}</div>
      {rule&&<div className="bk-law" data-turn={turn}>
        <strong>{rule.title}</strong><span>{rule.text}</span>
        <div className="bk-path" aria-hidden>{[0,1,2].map(n=>{
          const goal=boss==="drago"&&n===1;
          const suit=played[n]?.category || (goal?rule.suit:null);
          return <i key={n} data-goal={goal&&!played[n]} data-set={!!played[n]}>
            {suit?<PixelIcon kind={CATEGORY_ICON[suit]} size={21}/>:n+1}
          </i>
        })}</div>
      </div>}
      {grid}
      <footer><div aria-live="polite">
        <div className="bk-reserve"><span aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} data-left={i<remaining}/>)}</span>
          {remaining?remaining+" di 9 sul tavolo":win?"Mano chiusa":"Mano finita"}</div>
        <div>{log.at(-1) || (remaining===3?"Gioca le ultime 3. Poi ripeschi.":"Gioca 3 carte. Le altre restano qui.")}</div>
      </div>
        <button className="bk-tab" aria-expanded={drawer&&!win} disabled={win} onClick={()=>setDrawer(!drawer)}>{drawer&&!win?"Chiudi ×":toolName||"Attrezzi e registro"}</button></footer>
      {drawer&&!win&&<aside className="st-rail bk-drawer">{tools}</aside>}
    </section>
  </div>;
}
