import {GRATTATORE_DEFS} from "../../data/items.js";
import {PlayingCardFace} from "../PlayingCardFace.jsx";
import {Asset} from "../Asset.jsx";
import "./ticketPair.css";

export function TicketPair({pair,burned}){
  const tool=GRATTATORE_DEFS[pair.tool];
  return <section className="st-note ticket-pair" data-active={pair.active} role="status">
    <div><Asset id={"item-"+pair.tool} size={34} emoji={tool.emoji}/>
      <div><b>{pair.name}</b><span>{pair.active?tool.name+" + "+pair.partner:"Impugna "+tool.name}</span></div>
    </div>
    {burned?"Hai scartato una carta. Al prossimo sballo perdi.":pair.tip}
  </section>;
}

export function BurnedCard({cell}){
  return <div className="burned-playing-card" aria-label={"Carta scartata · "+cell.rank}>
    <PlayingCardFace rank={cell.rank} suit={cell.suit} isRed={cell.isRed}/>
    <strong>Scartata</strong>
  </div>;
}
