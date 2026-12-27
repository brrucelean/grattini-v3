import { FONT } from "../../data/theme.js";
import { ticketGuide } from "../../data/cards.js";
import { TicketThumb } from "../TicketThumb.jsx";
import "../kit/kit.css";
import "./ticketCounter.css";

const TIER = ["Comune", "Media", "Rara", "Leggendaria"];

// La superficie resta ferma. Solo il cartoncino interno si inclina.
export function TicketChoice({ card, onPick, gift = false, locked = false, i = 0 }) {
  const guide = ticketGuide(card);
  const tier = Math.min(4, Math.max(1, card.tier || 1));
  return (
    <article data-wear-card={card.id} className="tc-slip k-deal" style={{ "--i": i }} aria-label={card.name}>
      {!gift && (
        <span className="tc-edition">
          <span aria-hidden="true">{"★".repeat(tier)}</span> {TIER[tier - 1]}
        </span>
      )}
      <button type="button" className="tc-cover" disabled={locked} data-audio="card" onClick={onPick}
        aria-label={locked ? `${card.name}, serve un grattatore` : `Gratta ${card.name}`}>
        <TicketThumb card={card} width={gift ? 250 : 224} />
      </button>
      <p className="tc-rule">{guide.how}</p>
      {guide.risk && <p className="tc-risk">{guide.risk}</p>}
      <button className="tc-stub k-btn" type="button" onClick={onPick} disabled={locked}>
        {locked ? "Serve un grattatore" : <>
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
            <span className="tc-edition">{cards.length} {cards.length === 1 ? "biglietto" : "biglietti"} in tasca</span>
            <h2>Cosa gratti?</h2>
          </div>
          <button type="button" className="k-btn is-dark" onClick={onBack}>Torna indietro</button>
        </header>
        <div className="tc-display">
          {cards.map((card, idx) => (
            <TicketChoice key={idx} i={idx} card={card} onPick={() => onSelect(idx)}
              locked={card.requiresGrattatore && !hasGrattatore} />
          ))}
        </div>
      </div>
    </div>
  );
}
