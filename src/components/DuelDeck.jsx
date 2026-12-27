import {useEffect,useRef,useState} from "react";
import {PixelIcon,CATEGORY_ICON,SIGNS} from "./PixelIcon.jsx";

// Un solo indice per volta. Sul tavolo non esiste la faccia nascosta:
// un tratto incompleto mostra sempre e soltanto il simbolo della famiglia.
function Face({cell,index,tactic,used=false,children}) {
  const {word}=SIGNS[cell.category];
  return <div className="bank-face" data-suit={cell.category}>
    <div className="bank-field">
      <svg className="bank-scroll" viewBox="0 0 120 160" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden>
        <path d="M6 22V6H22M98 6H114V22M6 138V154H22M98 154H114V138"/>
        <path d="M6 30V126M114 30V126M27 6H93M27 154H93" strokeDasharray="1 3" strokeWidth="2"/>
        <path d="M13 57Q42 47 60 17Q78 47 107 57Q78 64 60 96Q42 64 13 57Z" fill="#0c123360"/>
        <circle cx="60" cy="57" r="32" fill="#ffefb028"/>
        <path d="M60 11l1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm-42 41 2 4 5 1-5 1-2 5-1-5-5-1 5-1zm84 0 2 4 5 1-5 1-2 5-1-5-5-1 5-1z" fill="currentColor"/>
      </svg>
      <span className="bank-serial" aria-hidden>{String(index+1).padStart(2,"0")}</span>
      <PixelIcon kind={CATEGORY_ICON[cell.category]} size="100%" />
      <strong>{word}</strong>
      {children || (used ? <span className="bank-played">{cell.name}</span> : <span className="bank-foil" data-ready={tactic?.active} aria-hidden>{tactic?.name || "✦"}</span>)}
    </div>
  </div>;
}

export const CARD_READ_MS=540;

export function DuelDeck({hand,cutKey,tactics=[],onPreview,nextMove,played,disabled,turn,onPlay,Scratch,nailState,onDeadAttempt}) {
  const [picked,choose]=useState(null);
  const buttons=useRef([]);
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
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.key];
    if(!step)return;
    e.preventDefault();
    let i=(index+step+hand.length)%hand.length;
    for(let n=0;n<hand.length;n++){
      if(hand[i] && !played.includes(i)){buttons.current[i]?.focus();return}
      i=(i+Math.sign(step)+hand.length)%hand.length;
    }
  };
  return <>
    <div className="bank-fan" data-lifted={!!pickedCell} aria-label="Carte sul tavolo" role="group">
      {hand.map((cell,i)=>{
        const rear=i<5, seat=rear?i-2:i-6.5;
        const position={"--seat":seat,"--arc":seat*seat,"--row":rear?"27%":"69%","--delay":i*30+"ms"};
        if(!cell)return <span key={i} className="felt-card bank-empty" style={position} aria-hidden="true"/>;
        const used=played.includes(i);
        const tactic=tactics[i];
        const see=()=>{if(!pickedCell&&!disabled&&!used)onPreview?.(i)};
        const leave=()=>onPreview?.(null);
        return <button key={i} ref={el=>{buttons.current[i]=el}} type="button" className="felt-card"
          aria-label={(i+1)+" · "+(used?cell.name+" · giocata":SIGNS[cell.category].word+" · scegli"+(tactic?" · "+tactic.name+" · "+tactic.text+(tactic.cue?" · "+tactic.cue:""):""))}
          disabled={disabled || used} data-used={used} data-rule={used||disabled||!tactic?.cue?undefined:tactic.special.shield?"risk":"bonus"} data-audio="card"
          tabIndex={pickedCell?-1:0}
          style={position}
          onPointerEnter={see} onFocus={see} onPointerLeave={leave} onBlur={leave}
          onPointerMove={e=>{
            if(e.buttons||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
            const r=e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--light-x",(e.clientX-r.left)*100/r.width+"%");
            e.currentTarget.style.setProperty("--light-y",(e.clientY-r.top)*100/r.height+"%");
          }}
          onClick={()=>{if(pickedCell)return; leave(); choose(i)}}
          onKeyDown={e=>navigate(e,i)}>
          <Face cell={cell} index={i} used={used} tactic={tactic}/>
        </button>
      })}
    </div>
    {pickedCell && <div className="bank-lift" data-reveal={reveal}
      onClick={e=>{if(e.target===e.currentTarget)cancel()}}
      onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();cancel()}}}>
      <div className="bank-chosen">
        <Face cell={pickedCell} index={picked}>
          <Scratch key={turn+"-"+picked} cell={pickedCell} index={picked} disabled={disabled}
            nailState={nailState} onDeadAttempt={onDeadAttempt} onRevealed={()=>onPlay(picked)} />
        </Face>
      </div>
      <div className="bank-hint" aria-hidden={reveal}>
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
