import { EDITIONS, printFactor } from "../utils/duelPrint.js";
import {useEffect,useRef,useState} from "react";
import {CHANGE_TO, CHANGE_COST} from "../utils/combat.js";
import {AudioEngine} from "../audio.js";
import {PixelIcon,CATEGORY_ICON,SIGNS} from "./PixelIcon.jsx";

import "./editions.css";
import {viceCounter} from "../utils/vices.js";

function printHint(cell,player){
  const stock=EDITIONS[cell.edition];
  if(!stock)return "";
  const factor=printFactor(cell.edition);
  if(cell.category==="DIFESA")return "Perfetta · "+viceCounter(player,cell.edition)+" danni. Se trovi Fortezza · "+(stock.fortress?"max €"+stock.fortress:"gratis");
  return cell.category==="DENARO" ? "Vincite "+factor+" · rischi invariati" : "Danni base "+factor+" · anche sul furto";
}
// Un solo indice per volta. Sul tavolo non esiste la faccia nascosta:
// un tratto incompleto mostra sempre e soltanto il simbolo della famiglia.
function Face({cell,index,tactic,used=false,children}) {
  const {word}=SIGNS[cell.category];
  return <div className="bank-face" data-suit={cell.category} data-stock={cell.edition} data-wear={cell.wear}>
    <div className="bank-field">
      <svg className="bank-scroll" viewBox="0 0 120 160" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden>
        <path d="M6 22V6H22M98 6H114V22M6 138V154H22M98 154H114V138"/>
        <path d="M6 30V126M114 30V126M27 6H93M27 154H93" strokeDasharray="1 3" strokeWidth="2"/>
        <path d="M13 57Q42 47 60 17Q78 47 107 57Q78 64 60 96Q42 64 13 57Z" fill="#0c123360"/>
        <circle cx="60" cy="57" r="32" fill="#ffefb028"/>
        <path d="M60 11l1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm-42 41 2 4 5 1-5 1-2 5-1-5-5-1 5-1zm84 0 2 4 5 1-5 1-2 5-1-5-5-1 5-1z" fill="currentColor"/>
      </svg>
      <span className="bank-serial" aria-hidden>{String(index+1).padStart(2,"0")}</span>
      <span className="bank-grade" aria-hidden="true">{printFactor(cell.edition)}</span>
      <PixelIcon kind={CATEGORY_ICON[cell.category]} size="100%" />
      <strong>{word}</strong>
      {children || (used ? <span className="bank-played">{cell.name}</span> : <span className="bank-foil" data-ready={tactic?.active} aria-hidden>{tactic?.name || "✦"}</span>)}
    </div>
  </div>;
}

export const CARD_READ_MS=540;

export function DuelDeck({hand,player,onChange,onSwap,cutKey,tactics=[],onPreview,nextMove,played,disabled,turn,onPlay,Scratch,nailState,onDeadAttempt}) {
  const [picked,choose]=useState(null);
  const buttons=useRef([]);
  const drag=useRef(null),suppress=useRef(false);
  useEffect(()=>{
    if(hand.length!==9)return;
    const timer=setTimeout(()=>AudioEngine.dealCards(9),0);
    return ()=>clearTimeout(timer);
  },[hand.length]);
  const clearDrag=()=>{
    const d=drag.current;
    if(!d)return;
    d.node.removeAttribute("data-drag");
    d.node.style.removeProperty("--dx");
    d.node.style.removeProperty("--dy");
    d.target?.removeAttribute("data-drop");
    drag.current=null;
  };
  useEffect(()=>{if(disabled)clearDrag();return clearDrag},[disabled,turn]);
  const move=e=>{
    const d=drag.current;
    if(!d || d.pointer!==e.pointerId)return;
    const x=e.clientX-d.x,y=e.clientY-d.y;
    if(!suppress.current && Math.hypot(x,y)<7)return;
    if(!suppress.current){onPreview?.(null);AudioEngine.cardTap()}
    suppress.current=true;
    d.node.dataset.drag="true";
    d.node.style.setProperty("--dx",x+"px");
    d.node.style.setProperty("--dy",y+"px");
    const target=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n!==d.node && n.matches("button.felt-card:enabled"));
    if(d.target!==target){
      d.target?.removeAttribute("data-drop");
      d.target=target;
      if(target)target.dataset.drop="true";
    }
  };
  useEffect(()=>choose(null),[turn,cutKey]);
  const pickedCell=hand[picked];
  const pickedTactic=tactics[picked];
  const reveal=picked!==null && played.includes(picked);
  const cancel=()=>{
    if(reveal || disabled)return;
    choose(null);
    buttons.current[picked]?.focus({preventScroll:true});
  };
  useEffect(()=>{
    if(!reveal)return;
    // Anche la carta Premio, senza barra di tempismo, resta leggibile all'incasso.
    const timer=setTimeout(()=>choose(null),CARD_READ_MS);
    return ()=>clearTimeout(timer);
  },[reveal]);
  const navigate=(e,index)=>{
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
    if(!step)return;
    e.preventDefault();
    let i=(index+step+hand.length)%hand.length;
    for(let n=0;n<hand.length;n++){
      if(hand[i] && !played.includes(i)){
        if(e.shiftKey && !disabled && picked===null){onSwap(index,i);AudioEngine.cardTap()}
        buttons.current[i]?.focus();return
      }
      i=(i+Math.sign(step)+hand.length)%hand.length;
    }
  };
  const seats=hand.flatMap((card,i)=>card && !played.includes(i)?[i]:[]);
  const back=seats.length>6?Math.ceil(seats.length/2):0;
  return <>
    <div data-size={seats.length} className="bank-fan" data-lifted={!!pickedCell} aria-label="Carte sul tavolo" role="group">
      {hand.map((cell,i)=>{
        const pos=seats.indexOf(i);
        if(pos<0)return null;
        const rear=pos<back, seat=rear?pos-(back-1)/2:pos-back-(seats.length-back-1)/2;
        const position={"--seat":seat,"--arc":seat*seat,"--row":!back?"46%":rear?"27%":"69%","--delay":i*74+"ms"};
        const used=played.includes(i);
        const tactic=tactics[i];
        const see=()=>{if(!pickedCell&&!disabled&&!used)onPreview?.(i)};
        const leave=()=>onPreview?.(null);
        return <button key={i} ref={el=>{buttons.current[i]=el}} type="button" className="felt-card"
          aria-label={(i+1)+" · "+EDITIONS[cell.edition]?.name+" · "+printHint(cell,player)+" · "+(used?cell.name+" · giocata":SIGNS[cell.category].word+" · scegli"+(tactic?" · "+tactic.name+" · "+tactic.text+(tactic.cue?" · "+tactic.cue:""):""))}
          disabled={disabled || used} data-used={used} data-rule={used||disabled||!tactic?.cue?undefined:tactic.special.shield?"risk":"bonus"} data-audio="card"
          tabIndex={pickedCell?-1:0}
          style={position}
          onPointerEnter={see} onFocus={see} onPointerLeave={leave} onBlur={leave}
          onPointerDown={e=>{
            if(e.button!==0 || !e.isPrimary || disabled || pickedCell)return;
            suppress.current=false;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current={node:e.currentTarget,pointer:e.pointerId,x:e.clientX,y:e.clientY};
          }}
          onPointerCancel={clearDrag} onLostPointerCapture={clearDrag}
          onPointerUp={e=>{
            if(drag.current?.pointer!==e.pointerId)return;
            const target=drag.current.target;
            clearDrag();
            if(target && !disabled){onSwap(i,buttons.current.indexOf(target));AudioEngine.cardTap()}
          }}
          onPointerMove={e=>{
            if(drag.current)return move(e);
            if(e.buttons||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
            const r=e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--light-x",(e.clientX-r.left)*100/r.width+"%");
            e.currentTarget.style.setProperty("--light-y",(e.clientY-r.top)*100/r.height+"%");
          }}
          onClick={e=>{if(pickedCell || (e.detail && suppress.current))return; leave(); choose(i)}}
          onKeyDown={e=>navigate(e,i)}>
          <Face cell={cell} index={i} used={used} tactic={tactic}/>
        </button>
      })}
    </div>
    {pickedCell && <div className="bank-lift" data-reveal={reveal}
      onClick={e=>{if(e.target===e.currentTarget)cancel()}}
      onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();cancel()}}}>
      <div className="bank-chosen" data-tilt="">
        <Face cell={pickedCell} index={picked}>
          <Scratch key={turn+"-"+picked} cell={pickedCell} index={picked} disabled={disabled}
            nailState={nailState} onDeadAttempt={onDeadAttempt} onRevealed={()=>onPlay(picked)} />
        </Face>
      </div>
      <div className="bank-hint" aria-hidden={reveal}>
        <small className="duel-stock">{EDITIONS[pickedCell.edition]?.name}</small>
        <span className="duel-power" data-stock={pickedCell.edition}>{printHint(pickedCell,player)}</span>
        <b>{pickedTactic?.name || "Gratta l’argento"}</b>
        {pickedTactic&&<span className="duel-tactic" data-ready={pickedTactic.active}>{pickedTactic.text}</span>}
        {pickedTactic?.cue && <span className="duel-cue" data-risk={!!pickedTactic.special.shield}>{pickedTactic.cue}</span>}
        {nextMove&&pickedCell.category==="DIFESA"&&nextMove.category!=="COMBATTIMENTO"&&!pickedTactic?.cancel&&
          <span className="duel-caution">Qui non attacca. Nessun colpo da parare.</span>}
        {nextMove?.category==="COMBATTIMENTO"&&pickedCell.category!=="DIFESA"&&
          <span className="duel-caution">Questa carta non para il {["steal","stealMoney"].includes(nextMove.effect)?"furto":"colpo"}.</span>}
        <span>Gratta o premi Spazio</span>
        {onChange && !reveal && <button className="naples-change" type="button" disabled={disabled}
          onClick={()=>{onChange(picked);choose(null)}}>
          Cambia in {({DIFESA:"Parata",DENARO:"Premio",COMBATTIMENTO:"Attacco"})[CHANGE_TO[pickedCell.category]]} · €{CHANGE_COST}
          <small>Una volta sola · nessuna mossa</small>
        </button>}
        <button type="button" disabled={reveal} onClick={cancel}>Rimetti giù · Esc</button>
      </div>
    </div>}
  </>;
}
