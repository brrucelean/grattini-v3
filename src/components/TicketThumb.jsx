import { ticketLayout, inset } from "../data/ticketLayout.js";
import { TicketHeader, ticketLight } from "./TicketHeader.jsx";

function gridOf(card) {
  switch (card.mechanic) {
    case "setteemezzo":  return [4,1];
    case "trap":        return [6,2];
    case "ruota":        return [3,1];
    case "doppioOnulla": return [1,1];
    default:             return [card.cols || 3, card.rows || 3];
  }
}

// Il contenitore riceve gli eventi su un piano fisso. Solo il figlio ruota:
// il bordo della carta non può causare un ciclo pointerleave / pointerenter.
export function TicketThumb({ card, width = 190, style, children }) {
  if (!card) return null;
  const layout = ticketLayout(card.id);
  const [cols,rows] = gridOf(card);
  return (
    <span className="ticket97-holder" {...ticketLight} style={{width,...style}}>
      <span className="ticket97">
        <TicketHeader card={card} layout={layout}/>
        <span className={`thumb-grid thumb-${card.id}`} style={{position:"absolute",inset:inset(layout.play),display:"grid",gap:"2%",
          gridTemplateColumns:`repeat(${cols},minmax(0,1fr))`,
          gridTemplateRows:`repeat(${rows},minmax(0,1fr))`,
          padding:0}}>
          {card.mechanic==="doppioOnulla"?<span className="thumb-lane97"/>:Array.from({length:cols*rows},(_,i)=><span className="ticket97-silver" key={i}/>)}
        </span>
        {children}
      </span>
    </span>
  );
}
