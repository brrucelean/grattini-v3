import { FONT } from "../../data/theme.js";
import { ticketGuide } from "../../data/cards.js";
import { TicketThumb } from "../TicketThumb.jsx";
import "../kit/kit.css";
import "./ticketCounter.css";

// Sul banco iniziale bastano un obiettivo e il costo dell’errore.
// La scheda aperta conserva tutte le regole del biglietto.
const firstLook = {
  fortunaFlash: ["Trova una coppia."],
  setteEMezzo: ["Batti il banco senza superare 7½.", "Se sballi, l’unghia peggiora."],
  portaFortuna: ["Trova 4 simboli uguali."],
  fintoMilionario: ["Trova il titolo vero. Hai 3 verifiche.", "Perdi o lasci? Paghi 5 €."],
  puzzle: ["Trova 3 forme uguali.", "Se perdi o lasci, subisci 1 o 2 danni."],
  boccaDrago: ["Incassa prima del secondo fuoco.", "Al secondo perdi tutto e subisci 1 danno."],
  miliardario: ["Incassa prima dello STOP.", "STOP azzera il premio. Lasciare costa 10 €."],
  ruota: ["Ferma i rulli. Incassa la coppia o tenta il tris."],
  doppioOnulla: ["Segui la pista fino alla bandiera.", "Tocchi il rosso? Un danno."],
  mahjong: ["La prossima cifra sarà più alta o più bassa?"],
  turistaPerSempre: ["4 uguali oppure 3 uguali e il jolly."],
};
const TIER = ["Comune", "Media", "Rara", "Leggendaria"];

// La superficie resta ferma. Solo il cartoncino interno si inclina.
export function TicketChoice({ card, onPick, gift = false, locked = false, i = 0 }) {
  const guide = ticketGuide(card);
  const [goal,risk]=(gift && firstLook[card.id]) || [guide.how,guide.risk];
  const tier = Math.min(4, Math.max(1, card.tier || 1));
  return (
    <article data-wear-card={card.id} className="tc-slip k-deal" style={{ "--i": i }} aria-label={card.name}>
      {!gift && (
        <span className="tc-edition">
          {card.stamped?"✓ TIMBRATO":<><span aria-hidden="true">{"★".repeat(tier)}</span> {TIER[tier - 1]}</>}
        </span>
      )}
      <button type="button" className="tc-cover" disabled={locked} data-audio="card" onClick={onPick}
        aria-label={locked ? `${card.name}, serve un grattatore` : `Gratta ${card.name}`}>
        <TicketThumb card={card} width={gift ? 250 : 224} />
      </button>
      <p className="tc-rule">{goal}</p>
      {risk && <p className="tc-risk">{risk}</p>}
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
