import { fmtMoney } from "../../utils/money.js";
import { TicketThumb } from "../TicketThumb.jsx";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { KBtn, KRuling } from "../kit/Kit.jsx";
import "../scratch/table.css";
import "./shop.css";

// ─── IL TABACCAIO ────────────────────────────────────────────────
// Banco Serie 97: chi serve in alto, biglietti e mensole a sinistra (si
// scorrono insieme), slot, Broker e tasca a destra.
// Cataloghi, prezzi e callback arrivano da ShopView invariati.

function Ticket({ card, price, rarity, can, i, onBuy, tooltip }) {
  return (
    <Tooltip text={tooltip}>
      <button type="button" className="sd-ticket k-deal" style={{ "--i": i }} onClick={onBuy} disabled={!can} data-audio="card"
        aria-label={`Compra ${card.name}, €${fmtMoney(price)}, vinci fino a €${card.maxPrize}`}>
        <span style={{ position: "relative", display: "block", aspectRatio: "4/3" }}>
          <TicketThumb card={{ ...card, cost: price }} width="100%" />
          {rarity === "VIP" && <span className="k-stamp" style={{ position: "absolute", left: -4, top: -8, zIndex: 6 }}>VIP</span>}
        </span>
        <span className="sd-price">€{fmtMoney(price)}<small>{can ? "compra" : "non bastano"}</small></span>
      </button>
    </Tooltip>
  );
}

function Goods({ id, def, price, can, onBuy, uses }) {
  return (
    <Tooltip text={`${def.name}\n${def.desc || ""}`}>
      <button type="button" className="st-tool k-tilt k-foil" data-tilt="" data-audio="item" data-tool={uses ? id : undefined} onClick={onBuy} disabled={!can} aria-label={`Compra ${def.name}, €${fmtMoney(price)}`}>
        <Asset id={`item-${id}`} emoji={def.emoji} size={42} />
        <span className="nm">{def.name}</span>
        <span className="us">€{fmtMoney(price)}{uses && <small style={{ fontSize: 15, color: "#5a5340" }}> · {uses}</small>}</span>
      </button>
    </Tooltip>
  );
}

function SlotMachine({ reels, spinning, result, cost, prizes, canPay, onSpin }) {
  const win = !spinning && result && result.type !== "lose";
  return (
    <section aria-label="Slot machine" className={`sd-slot${spinning ? " is-spinning" : ""}`}>
      <h3>SLOT</h3>
      <div className="sd-reels">
        {reels.map((sym, i) => <div key={i} className={`sd-reel${win ? " is-win" : ""}`}><span>{sym}</span></div>)}
      </div>
      <div aria-live="polite" className="sd-say" style={win ? { color: "#ffcf38" } : undefined}>
        {spinning ? "Gira, gira, gira…" : result ? result.text : "Servono due simboli uguali."}
      </div>
      <div className="sd-pays"><span>2 uguali €{prizes.small}</span><span>3 uguali €{prizes.jackpot}</span><span>777 €{prizes.superjackpot}</span></div>
      <KBtn onClick={onSpin} disabled={spinning || !canPay}>{canPay ? `Tira la leva €${cost}` : `Ti servono €${cost}`}</KBtn>
    </section>
  );
}

export function ShopDesk({
  player, punchline, cards, vipCards, grattatori, consumabili, vipItems,
  slot, broker, onBuyCard, onBuyItem, onBuyGrattatore, onScratch, onScratchCard, onLeave,
}) {
  const pocket = player.scratchCards;
  const usesOf = (def) => def.maxUses === 99 ? "senza limite" : `${def.maxUses} ${def.maxUses === 1 ? "uso" : "usi"}`;

  return (
    <div className="k-felt sd-root">
      <header className="k-paper sd-head">
        <div className="sd-face"><Asset id="spr-tabaccaio-v3" emoji="🏪" size={150} style={{ position: "absolute", maxWidth: "none", width: 150, height: 225, left: -36, top: -4 }} /></div>
        <div><h2>Il Tabaccaio</h2><p>{punchline}</p></div>
        <div className="k-row" style={{ flexWrap: "nowrap", paddingBottom: 6 }}>
          <KBtn onClick={onScratch} disabled={!pocket.length}>{pocket.length ? `Gratta (${pocket.length})` : "Tasca vuota"}</KBtn>
          <KBtn kind="dark" onClick={onLeave}>Esci</KBtn>
        </div>
      </header>

      <div className="sd-main">
        <div className="sd-shelves">
          <KRuling>Biglietti</KRuling>
          <div className="sd-tickets">
            {[...cards, ...vipCards].map((c, i) => <Ticket key={c.card.id} {...c} i={i} can={player.money >= c.price} onBuy={() => onBuyCard(c.card.id)} />)}
          </div>
          <KRuling>Grattatori</KRuling>
          <div className="sd-items">
            {grattatori.map(({ id, def, price }) => (
              <Goods key={id} id={id} def={def} price={price} uses={usesOf(def)} can={player.money >= price} onBuy={() => onBuyGrattatore(id)} />
            ))}
          </div>
          <KRuling>Oggetti</KRuling>
          <div className="sd-items">
            {[...consumabili, ...vipItems].map(({ id, def, price, isGrattatore }) => (
              <Goods key={id} id={id} def={def} price={price} uses={isGrattatore ? usesOf(def) : null} can={player.money >= price}
                onBuy={() => (isGrattatore ? onBuyGrattatore(id) : onBuyItem(id))} />
            ))}
          </div>
        </div>

        <div className="sd-side">
          <SlotMachine {...slot} />
          {broker.offer && (
            <section className="k-sheet" style={{ fontSize: 18, lineHeight: 1.22, flexShrink: 0 }}>
              <b style={{ fontWeight: 400, fontSize: 21, color: "#b32917" }}>Il Broker</b>
              <p style={{ margin: "4px 0 12px" }}>«Sei al verde? Ti do €50 adesso. Dal boss me ne ridai 80.»</p>
              <KBtn size="small" kind="red" onClick={broker.onAccept}>Prendi €50</KBtn>
            </section>
          )}
          {broker.debt > 0 && <div className="st-note is-bad">Devi €{broker.debt} al Broker. Te li chiede dal prossimo boss.</div>}
          <section className="k-plate sd-pocket">
            <div className="k-spread"><span className="k-label">In tasca</span><span>{pocket.length || ""}</span></div>
            <div>
              {pocket.length === 0 ? <span className="k-note" style={{ fontSize: 17 }}>Vuota. Compra un biglietto e poi cliccalo qui per grattarlo.</span> : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12, padding: "2px 4px 8px 2px" }}>
                  {pocket.map((c, i) => (
                    <Tooltip key={i} text={`${c.name}\nClicca per grattarlo.`}>
                      <button type="button" className="mini k-pop" onClick={() => (onScratchCard ? onScratchCard(i) : onScratch())} aria-label={`Gratta ${c.name}`}>
                        <TicketThumb card={c} width="100%" />
                      </button>
                    </Tooltip>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
