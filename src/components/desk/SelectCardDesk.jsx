import { FONT } from "../../data/theme.js";
import { ticketGuide } from "../../data/cards.js";
import { TicketThumb } from "../TicketThumb.jsx";
import "./ticketCounter.css";

const TIER = ["COMUNE", "MEDIA", "RARA", "LEGGENDARIA"];

// La superficie resta ferma. Solo il cartoncino interno si inclina.
export function TicketChoice({ card, onPick, gift = false, locked = false }) {
  const tier = Math.min(4, Math.max(1, card.tier || 1));
  return (
    <article className="tc-slip" aria-label={card.name}>
      {!gift && (
        <span className="tc-edition">
          <span aria-hidden="true">{"★".repeat(tier)}</span> {TIER[tier - 1]}
        </span>
      )}
      <button type="button" className="tc-cover" disabled={locked} data-audio="card" onClick={onPick}
        aria-label={locked ? `${card.name}, serve un grattatore` : `Gratta ${card.name}`}>
        <TicketThumb card={card} width={280} />
      </button>
      <p className="tc-rule">{ticketGuide(card).how}</p>
      {card.malus && <p className="tc-risk">! {card.malus.desc}</p>}
      {card.requiresGrattatore && !locked && <p className="tc-risk">Richiede un grattatore in mano</p>}
      <button className="tc-stub" type="button" onClick={onPick} disabled={locked}>
        {locked ? "PRENDI UN GRATTATORE" : <>
          <span>GRATTA</span>
          <span className="tc-limit">FINO A €{card.maxPrize}</span>
        </>}
      </button>
    </article>
  );
}

export function SelectCardDesk({ cards, onSelect, onBack, hasGrattatore }) {
  return (
    <div className="tc-felt" style={{ fontFamily: FONT }}>
      <div className="tc-inner">
        <header className="tc-heading">
          <div>
            <span className="tc-edition">IN TASCA · {cards.length} {cards.length === 1 ? "BIGLIETTO" : "BIGLIETTI"}</span>
            <h2>Cosa gratti?</h2>
          </div>
          <button type="button" className="tc-back" onClick={onBack}>← TORNA INDIETRO</button>
        </header>
        <div className="tc-display">
          {cards.map((card, idx) => (
            <TicketChoice key={idx} card={card} onPick={() => onSelect(idx)}
              locked={card.requiresGrattatore && !hasGrattatore} />
          ))}
        </div>
      </div>
    </div>
  );
}
