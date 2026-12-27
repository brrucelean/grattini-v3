import {useEffect,useRef,useState} from "react";
import {AudioEngine} from "../audio.js";
import {PixelIcon,CATEGORY_ICON,SIGNS} from "./PixelIcon.jsx";

import "./editions.css";
const editions={carta:"Comune · Carta",china:"Insolita · China",lamina:"Rara · Lamina",holo:"Speciale · Holo"};
const pen={
  COMBATTIMENTO:"M15 66 66 13 83 7 78 24 27 77 M24 68 73 18 M11 57 37 83 42 79 16 53Z M16 70 4 83 10 90 23 77 M49 42 58 34 M56 46 65 38 M69 29 74 25 M6 30 16 36M22 18l4 10M58 67l10 4",
  DIFESA:"M45 6Q60 18 80 20L76 54Q72 71 44 87Q13 68 12 50L9 19Q28 19 45 6Z M45 13Q33 22 17 25L19 49Q22 65 44 79L45 13 M45 79Q72 59 71 45L73 25Q59 23 46 14 M48 22l7-4M48 33l14-10M47 44l22-16M47 56l22-17M47 66l20-15M49 73l11-8 M24 31l9-3",
  DENARO:"M15 27Q43 30 71 17L81 62Q52 78 19 73Z M18 30L23 68Q54 71 76 60L67 23Q44 34 18 30 M12 35 6 36 14 82Q40 82 66 73 M53 34Q31 29 36 52Q40 69 57 58 M30 46l22-4 M32 52l19-4 M60 10l5-8M47 16l-3-9M75 11l9-5"
};
function Sketch({suit}){
  return <svg viewBox="0 0 90 94" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={pen[suit]} transform="translate(-2 2) rotate(2 45 46)" opacity=".37"/>
    <path d={pen[suit]}/>
  </svg>;
}

// Un solo indice per volta. Sul tavolo non esiste la faccia nascosta:
// un tratto incompleto mostra sempre e soltanto il simbolo della famiglia.
function Face({cell,index,tactic,used=false,children}) {
  const {word}=SIGNS[cell.category];
  return <div className="bank-face" data-suit={cell.category} data-stock={cell.edition}>
    <div className="bank-field">
      <svg className="bank-scroll" viewBox="0 0 120 160" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden>
        <path d="M6 22V6H22M98 6H114V22M6 138V154H22M98 154H114V138"/>
        <path d="M6 30V126M114 30V126M27 6H93M27 154H93" strokeDasharray="1 3" strokeWidth="2"/>
        <path d="M13 57Q42 47 60 17Q78 47 107 57Q78 64 60 96Q42 64 13 57Z" fill="#0c123360"/>
        <circle cx="60" cy="57" r="32" fill="#ffefb028"/>
        <path d="M60 11l1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm-42 41 2 4 5 1-5 1-2 5-1-5-5-1 5-1zm84 0 2 4 5 1-5 1-2 5-1-5-5-1 5-1z" fill="currentColor"/>
      </svg>
      <span className="bank-serial" aria-hidden>{String(index+1).padStart(2,"0")}</span>
      <span className="bank-grade" aria-hidden="true">{{carta:"I",china:"II",lamina:"III",holo:"IV"}[cell.edition]}</span>
      {cell.edition==="china"?<Sketch suit={cell.category}/>:<PixelIcon kind={CATEGORY_ICON[cell.category]} size="100%" />}
      <strong>{word}</strong>
      {children || (used ? <span className="bank-played">{cell.name}</span> : <span className="bank-foil" data-ready={tactic?.active} aria-hidden>{tactic?.name || "✦"}</span>)}
    </div>
  </div>;
}

export const CARD_READ_MS=540;

export function DuelDeck({hand,onSwap,cutKey,tactics=[],onPreview,nextMove,played,disabled,turn,onPlay,Scratch,nailState,onDeadAttempt}) {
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
          aria-label={(i+1)+" · "+editions[cell.edition]+" · "+(used?cell.name+" · giocata":SIGNS[cell.category].word+" · scegli"+(tactic?" · "+tactic.name+" · "+tactic.text+(tactic.cue?" · "+tactic.cue:""):""))}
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
        <small className="duel-stock">{editions[pickedCell.edition]}</small>
        <b>{pickedTactic?.name || "Gratta l’argento"}</b>
        {pickedTactic&&<span className="duel-tactic" data-ready={pickedTactic.active}>{pickedTactic.text}</span>}
        {pickedTactic?.cue && <span className="duel-cue" data-risk={!!pickedTactic.special.shield}>{pickedTactic.cue}</span>}
        {nextMove&&pickedCell.category==="DIFESA"&&nextMove.category!=="COMBATTIMENTO"&&!pickedTactic?.cancel&&
          <span className="duel-caution">Qui non attacca. Nessun colpo da parare.</span>}
        {nextMove?.category==="COMBATTIMENTO"&&pickedCell.category!=="DIFESA"&&
          <span className="duel-caution">Questa carta non para il {["steal","stealMoney"].includes(nextMove.effect)?"furto":"colpo"}.</span>}
        <span>Gratta o premi Spazio</span>
        <button type="button" disabled={reveal} onClick={cancel}>Rimetti giù · Esc</button>
      </div>
    </div>}
  </>;
}
