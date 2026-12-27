import { PrintMark } from "./PrintMark.jsx";
import { ticketLayout, inset } from "../data/ticketLayout.js";
import { TicketHeader, ticketLight } from "./TicketHeader.jsx";

// Una stampa neutra per tipo. Mai leggere i simboli o le cifre della partita.
function Proof({card}){
  const silver = count => Array.from({length:count},(_,i)=><span className="ticket97-silver" key={i}/>);
  switch(card.id){
    case "mahjong":
      return <>{silver(3)}<span className="thumb-arrows"/></>;
    case "setteEMezzo":
      return <>{silver(4)}<span className="thumb-award"><span className="ticket97-silver"/></span></>;
    case "fintoMilionario":
      if(!card.bluffCard&&!card.isContrabbando)return <>
        <span className="thumb-uv"><i/><i/><i/></span>{silver(9)}
      </>;
      break;
    case "jackpotMix":
      return <>{[0,1,2].map(n=><span className="thumb-circuit" key={n}>{silver(3)}</span>)}</>;
    case "ruota":
      return <>
        {["🍒","💎","🔔"].map(symbol=><span key={symbol} className="thumb-reel">
          <PrintMark symbol={symbol} size="80%"/>
        </span>)}
        {silver(3)}
      </>;
    case "tredici":
      return <>
        <span className="ticket97-silver"/>
        <span className="thumb-bets">{[0,1,2,3].map(n=><i key={n}/>)}</span>
        <span className="thumb-wheel"><i/></span>
      </>;
    case "doppioOnulla":
      return <svg aria-hidden="true" className="thumb-lane97" viewBox="0 0 160 60" preserveAspectRatio="none">
            {["#e95a48","#ccd3de","#4d5974"].map((stroke,i)=><path key={stroke} d="M0 30 C18 30 18 14 31 14 S48 46 64 46 S80 14 96 14 S112 43 128 43 S144 30 160 30" fill="none" stroke={stroke} strokeWidth={[22,14,2][i]} strokeDasharray={i===2?"4 3":undefined}/>)}
            <path fill="#fff5d4" d="M146 21h12v18h-12z"/><path fill="#10172b" d="M146 21h6v6h-6zM152 27h6v6h-6zM146 33h6v6h-6z"/>
          </svg>;
  }
  return silver(card.id==="boccaDrago"?12:(card.cols||3)*(card.rows||3));
}

// Il contenitore riceve gli eventi su un piano fisso. Solo il figlio ruota:
// il bordo della carta non può causare un ciclo pointerleave / pointerenter.
export function TicketThumb({ card, width = 190, style, children, used = false }) {
  if (!card) return null;
  const layout = ticketLayout(card.id);
  const generic=card.id==="fintoMilionario"&&(card.bluffCard||card.isContrabbando);
  return (
    <span className="ticket97-holder" {...ticketLight} style={{width,...style}}>
      <span className="ticket97">
        <TicketHeader card={card} layout={layout}/>
        <span className={`thumb-grid thumb-${generic?"standard":card.id}`} aria-hidden="true"
          style={{inset:inset(layout.play),"--cols":card.cols||3,"--rows":card.rows||3}}>
          {used ? <span className="thumb-used">GRATTATO</span> : <Proof card={card}/>}
        </span>
        {children}
      </span>
    </span>
  );
}
