import { PlayingCardFace } from "../PlayingCardFace.jsx";
import "./table.css";

// ─── IL BANCO — Sette e Mezzo ────────────────────────────────────
// L'avversario sta di fronte, sopra le tue carte: le sue due carte scoperte,
// il suo punteggio accanto al tuo e una frase che dice chi sta vincendo e
// cosa ti serve. Il Banco non pesca: quello che vedi è il punteggio finale.

export const half = (n) => {
  const whole = Math.floor(n), rest = n - whole;
  return rest >= 0.5 ? `${whole || ""}½` : String(whole);
};

function verdict({ total, mine, played, busted, ahead, unbeatable, closed }) {
  if (busted) return ["Hai sballato", "Oltre 7½ vince il Banco."];
  if (closed) return ahead ? ["Hai battuto il Banco", null] : ["Vince il Banco", "Non l'hai superato."];
  if (unbeatable) return ["Ha 7½: non si batte", "Lascia il biglietto, salvi l'unghia."];
  if (ahead) return ["Stai vincendo!", mine === 7.5 ? "Hai il massimo: incassa." : "Fermati e incassa."];
  if (played === 0) return [`Fai più di ${half(total)}`, "ma non andare oltre 7½."];
  return [mine === total ? "Pari: vince lui" : "Vince lui, per ora", `Ti serve più di ${half(total)}: gratta ancora.`];
}

export function BancoTable({ cards, ...state }) {
  const { total, mine, busted, ahead } = state;
  const [title, sub] = verdict(state);
  return (
    <section className="st-banco k-drop" aria-label="Il Banco">
      <div>
        <h3>IL BANCO</h3>
        <div className="who">Ha già giocato: queste sono le sue carte.</div>
      </div>
      <div className="st-hand">
        {cards.map((c, i) => (
          <div key={i} className="st-pcard" style={{ "--i": i }}><PlayingCardFace rank={c.rank} suit={c.suit} isRed={c.isRed} /></div>
        ))}
      </div>
      <div className="st-verdict" aria-live="polite">{title}{sub && <small>{sub}</small>}</div>
      <div className="st-score">
        <div className={ahead ? undefined : "is-lead"}>BANCO<b>{half(total)}</b></div>
        <div className={busted ? "is-bust" : ahead ? "is-lead" : undefined}>TU<b key={mine} className="k-pop">{half(mine)}</b></div>
      </div>
    </section>
  );
}
