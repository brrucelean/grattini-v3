import { useEffect, useState } from "react";
import { FONT } from "../../data/theme.js";
import { AudioEngine } from "../../audio.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { Asset } from "../Asset.jsx";
import { msgPlainText } from "../DialogueBox.jsx";
import { TicketChoice } from "../desk/SelectCardDesk.jsx";

function Carmelo({ line }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  const done = reduced || n >= line.length;
  useEffect(() => {
    if (done) return;
    let i = 0;
    const iv = setInterval(() => {
      i++;
      setN(i);
      if (i % 3 === 0 && line[i] && line[i] !== " ") AudioEngine.dialogueTick?.();
      if (i >= line.length) clearInterval(iv);
    }, 28);
    return () => clearInterval(iv);
  }, [line, done]);

  return (
    <button className="tc-paper tc-carmelo" type="button" onClick={() => setN(line.length)}
      disabled={done} aria-label={`Nonno Carmelo. ${line}`}>
      <Asset id="spr-vecchio" emoji="👴" size={106} className="tc-face" />
      <span>
        <span className="tc-byline">
          <span>Nonno Carmelo</span>
          <span className="tc-skip">{done ? "TABACCHI  /  SERIE ’97" : "CLIC PER SALTARE →"}</span>
        </span>
        {/* Riserva le righe finali anche durante la battitura. */}
        <span className="tc-lines">{done ? line : line.slice(0, n)}{!done &&
          <span style={{ visibility: "hidden" }}>{line.slice(n)}</span>}</span>
      </span>
    </button>
  );
}

export function IntroDesk({ messages, cards, prizes, onScratch, onRefuse, onPocket }) {
  const choosing = cards.length === 0 && prizes.length >= 3;
  const line = messages.slice(choosing ? -2 : -1).map(msgPlainText).join("\n");
  return (
    <div className="tc-felt" style={{ fontFamily: FONT }}>
      <div className="tc-inner tc-intro">
        <Carmelo key={line} line={line} />
        {choosing ? (
          <>
            <h2 className="tc-ruling">Scegli un solo premio</h2>
            <div className="tc-display">
              {prizes.map((ip, idx) => (
                <button key={idx} type="button" className="tc-paper tc-prize" onClick={() => onPocket(ip)}>
                  <span>{ip.cardName}</span>
                  <span className="tc-value">{ip.prize > 0 ? `€${ip.prize}` : "€0"}</span>
                  <span className="tc-stub">INTASCA</span>
                </button>
              ))}
            </div>
          </>
        ) : cards.length > 0 && (
          <>
            <h2 className="tc-ruling">Grattini gratis <span>{cards.length} / 3 rimasti</span></h2>
            <div className="tc-display">
              {cards.map(card => (
                <TicketChoice key={card.id} card={card} gift onPick={() => onScratch(card)} />
              ))}
            </div>
            <footer className="tc-foot">
              <p>Ogni 3 caselle l’unghia si consuma.<br />
                Se è marcia vinci solo il 25%. Se è morta il biglietto si annulla.</p>
              <button type="button" className="tc-back" onClick={onRefuse}>RIFIUTA · SALVI LE UNGHIE E RINUNCI AI PREMI</button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
