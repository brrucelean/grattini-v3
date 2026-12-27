import { fmtMoney } from "../../utils/money.js";
import { introResult } from "../../utils/ticketBeats.js";
import { FONT } from "../../data/theme.js";
import { msgPlainText } from "../../utils/message.js";
import { KBtn, Typed, useTyped } from "../kit/Kit.jsx";
import { Counter } from "../cast/Quinte.jsx";
import { FirstStroke } from "./FirstStroke.jsx";
import { TicketChoice } from "../desk/SelectCardDesk.jsx";

function Carmelo({ line, children }) {
  const { shown, skip } = useTyped(line);
  return (
    <Counter id="vecchio" label="Nonno Carmelo" className={children?"has-sample":""} onSkip={skip}>
            <div><h2 style={{ marginBottom: 7 }}>Nonno Carmelo</h2><p className="k-line" ><Typed shown={shown} text={line} /></p></div>
      {children}
    </Counter>
  );
}

export function IntroDesk({ messages, cards, prizes, onGuide, buttonIndex, equipped, onEquip, calm, onScratch, onRefuse, onEmpty, onPocket }) {
  const {winners,choosing,empty,best}=introResult(cards,prizes);
  const line = empty ? "Tre buchi nell’acqua. Al primo incrocio scegli bene, ragazzo." : messages.slice(choosing ? -2 : -1).map(msgPlainText).join("\n");
  return (
    <div className="tc-felt q-counter-room" style={{ fontFamily: FONT }}>
      <div className="tc-inner tc-intro" data-deal={prizes.length===0}>
        <Carmelo line={line}>
          {!prizes.length && buttonIndex>=0 && <FirstStroke calm={calm} equipped={equipped} onToggle={()=>onEquip(buttonIndex)}/>}
        </Carmelo>
        {empty ? (
          <>
            <h2 className="tc-ruling">Nessun premio <span>3 su 3 grattati</span></h2>
            <div className="tc-display"><KBtn onClick={onEmpty}>Vai alla mappa</KBtn></div>
          </>
        ) : choosing ? (
          <>
            <h2 className="tc-ruling">{winners.length===1 ? "Il tuo premio" : "Tieni un solo premio"}</h2>
            <div className="tc-display">
              {winners.map((ip, idx) => (
                <button key={idx} type="button" data-audio="coin" className="tc-prize k-tilt k-foil k-deal" data-tilt="" style={{ "--i": idx }} onClick={() => onPocket(ip)}>
                  <span>{ip.cardName}</span>
                  <span className="tc-value">€{fmtMoney(Math.max(0, ip.prize))}</span>
                  <span className="k-btn">{winners.length===1 ? "Incassa" : "Tieni questo"}</span>
                </button>
              ))}
            </div>
          </>
        ) : cards.length > 0 && (
          <>
            <h2 className="tc-ruling">{prizes.length ? (cards.length === 1 ? "Ultimo biglietto" : "Ne restano " + cards.length) : "Scegli il primo biglietto"}
              <span>{prizes.length ? "In gioco · €" + fmtMoney(best) : "Gratis"}</span></h2>
            <div className="tc-display">
              {cards.map((card, i) => (
                <TicketChoice key={card.id} i={i} card={card} gift onPick={() => onScratch(card)} />
              ))}
            </div>
            <footer className="tc-foot">
              <button type="button" className="tc-guide" aria-label="Come si gioca?" onClick={onGuide}>Come si gioca?</button>
              <p>{best > 0 ? "Se esci adesso perdi il premio." : !prizes.length ? "Gratta i tre omaggi e incassa un solo premio." : "Completa i tre biglietti e scegli il premio."}</p>
              <KBtn kind="dark" size="small" onClick={onRefuse}>{best > 0 ? "Esci senza premio" : "Passa alla mappa"}</KBtn>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
