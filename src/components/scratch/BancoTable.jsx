import { PlayingCardFace } from "../PlayingCardFace.jsx";
import { rankFates } from "../../utils/ticketPlay.js";
import { SETTE_PRIZES, setteEMezzoPrize } from "../../data/cards.js";
import "./table.css";

// ─── IL BANCO — Sette e Mezzo ────────────────────────────────────
// L'avversario sta di fronte, sopra le tue carte: le sue due carte scoperte,
// il suo punteggio accanto al tuo e una frase che dice chi sta vincendo e
// cosa ti serve. Il Banco non pesca: quello che vedi è il punteggio finale.

export const half = (n) => {
  const whole = Math.floor(n), rest = n - whole;
  return rest >= 0.5 ? `${whole || ""}½` : String(whole);
};

// Quali carte farebbero sballare adesso.
export function bustHint(mine) {
  const room = 7.5 - mine;
  if (room >= 7) return "Ora non puoi sballare.";
  if (room < 1) return "Ti salvano solo J, Q e K.";
  const from = Math.floor(room) + 1;
  return from === 7 ? "Sballi solo col 7." : `Sballi dal ${from} in su.`;
}

function verdict({ total, mine, played, busted, ahead, sure, closed, base, waiting }) {
  if (busted) return ["Hai sballato", "Oltre 7½ vince il Banco."];
  if (waiting) return ["Banco battuto", "Gratta il premio qui sotto."];
  if (closed) return ahead ? ["Hai battuto il Banco", null] : ["Vince il Banco", "Non l'hai superato."];
  if (sure) return ["Vittoria sicura", "Grattale tutte: fai 7½ esatto."];
  if (ahead) return [base ? "Puoi prendere €"+setteEMezzoPrize(mine,total,base) : "Sei avanti. Puoi fermarti", bustHint(mine)];
  if (played === 0) return [`Fai più di ${half(total)}`, "ma non andare oltre 7½."];
  return [mine === total ? "Pari: vince lui" : "Vince lui, per ora", bustHint(mine)];
}

export function BancoTable({ cards, ...state }) {
  const { total, mine, busted, ahead } = state;
  const [title, sub] = verdict(state);
  const showRisk = state.played>0 && !state.closed && !state.sure && !state.doubleCell;
  return (
    <section className="st-banco k-drop" aria-label="Il Banco">
      <div>
        <h3>IL BANCO</h3>
        <div className="who">7½ · €{SETTE_PRIZES.exact}</div>
      </div>
      <div className="st-hand">
        {cards.map((c, i) => (
          <div key={i} className="st-pcard" style={{ "--i": i }}><PlayingCardFace rank={c.rank} suit={c.suit} isRed={c.isRed} /></div>
        ))}
      </div>
      <div className="st-verdict" aria-live="polite">
        {title}
        {showRisk && <div className="st-ranks" aria-label="Valori della prossima carta">
          {rankFates(mine).map(({rank,result})=><span key={rank} data-rank={result}
            aria-label={rank+(result==="exact"?" sette e mezzo":result==="bust"?" sballi":" salvi")}>{rank}</span>)}
        </div>}
        {state.doubleCell && !state.closed ? <small>Il Disco scopre due carte insieme quando possibile.</small> : sub && <small>{sub}</small>}
      </div>
      <div className="st-score">
        <div className={ahead ? undefined : "is-lead"}>BANCO<b>{half(total)}</b></div>
        <div className={busted ? "is-bust" : ahead ? "is-lead" : undefined}>TU<b key={mine} className="k-pop">{half(mine)}</b></div>
      </div>
    </section>
  );
}
