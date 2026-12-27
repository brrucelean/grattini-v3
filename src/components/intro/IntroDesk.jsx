import { fmtMoney } from "../../utils/money.js";
import { FONT } from "../../data/theme.js";
import { msgPlainText } from "../../utils/message.js";
import { KBtn, Typed, useTyped } from "../kit/Kit.jsx";
import { Counter } from "../cast/Quinte.jsx";
import { TicketChoice } from "../desk/SelectCardDesk.jsx";

function Carmelo({ line }) {
  const { shown, skip } = useTyped(line);
  return (
    <Counter id="vecchio" label="Nonno Carmelo" onSkip={skip}>
            <div><h2 style={{ marginBottom: 7 }}>Nonno Carmelo</h2><p className="k-line" ><Typed shown={shown} text={line} /></p></div>
    </Counter>
  );
}

export function IntroDesk({ messages, cards, prizes, onScratch, onRefuse, onPocket }) {
  const best = Math.max(0, ...prizes.map(p => p.prize));
  const choosing = cards.length === 0 && prizes.length >= 3;
  const line = messages.slice(choosing ? -2 : -1).map(msgPlainText).join("\n");
  return (
    <div className="tc-felt q-counter-room" style={{ fontFamily: FONT }}>
      <div className="tc-inner tc-intro" data-deal={prizes.length===0}>
        <Carmelo line={line} />
        {choosing ? (
          <>
            <h2 className="tc-ruling">Tieni un solo premio</h2>
            <div className="tc-display">
              {prizes.map((ip, idx) => (
                <button key={idx} type="button" data-audio="coin" className="tc-prize k-sheet k-tilt k-foil k-deal" data-tilt="" style={{ "--i": idx }} onClick={() => onPocket(ip)}>
                  <span>{ip.cardName}</span>
                  <span className="tc-value">€{fmtMoney(Math.max(0, ip.prize))}</span>
                  <span className="k-btn">Tieni questo</span>
                </button>
              ))}
            </div>
          </>
        ) : cards.length > 0 && (
          <>
            <h2 className="tc-ruling">Biglietti gratis <span>{cards.length === 1 ? "Ultimo biglietto" : "Ne restano " + cards.length}</span>
              <span>{prizes.length ? "Miglior premio €" + fmtMoney(best) : "Alla fine tieni un premio"}</span></h2>
            <div className="tc-display">
              {cards.map((card, i) => (
                <TicketChoice key={card.id} i={i} card={card} gift onPick={() => onScratch(card)} />
              ))}
            </div>
            <footer className="tc-foot">
              <p>{best > 0 ? "Finisci i tre biglietti per scegliere un premio. Se esci ora, lasci tutto a Carmelo."
                : "Prima di grattare, clicca il Bottone a destra. Salva l’unghia per un biglietto."}</p>
              <KBtn kind="dark" size="small" onClick={onRefuse}>{best > 0 ? "Esci senza premio" : "No grazie, tengo le unghie"}</KBtn>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
