import { TOKENS, TOKEN_RARITY, POUCH_SIZE, PEDINARO } from "../../data/tokens.js";
import { canBarterWith, barterNeed, barterValue } from "../../utils/tokens.js";
import { KBtn, KRuling, KScreen, Typed, useTyped } from "../kit/Kit.jsx";
import { StagePortrait } from "../desk/StagePortrait.jsx";
import { hasAsset } from "../../assets/registry.js";
import { Pedina } from "../map/Pedina.jsx";
import { TokenCard } from "./TokenCard.jsx";

// ─── IL PEDINARO — vende e scambia pedine ────────────────────────
// Due pedine a visita: una in vendita, una da scambiare (con una tua pedina
// che valga almeno il 60%, oppure 2 biglietti). Alla prima visita, se hai solo
// l'Ottone, una è in regalo. Tutte le regole stanno in utils/tokens.js.
function Offer({ id, mode, i, visit, tokens, money, tickets, onBuy, onBarterToken, onBarterTickets, onGift }) {
  const price = TOKEN_RARITY[TOKENS[id].rarity].price;
  const owned = tokens.pouch.includes(id);
  const gone = !!visit.done[id] || owned;
  const givers = tokens.pouch.filter(g => g !== tokens.equipped && canBarterWith(g, id));
  const need = PEDINARO.barterTickets;

  return (
    <section className="k-deal" style={{ "--i": i, display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
      <TokenCard id={id} badge={gone ? "Presa" : visit.gift ? "In regalo" : mode === "sale" ? `€${price}` : "Scambio"} />
      {gone ? <div style={{ textAlign: "center", fontSize: 18 }}>{owned ? "È tra le tue pedine." : "L'hai già presa."}</div>
        : visit.gift ? <KBtn onClick={() => onGift(id)}>Prendila gratis</KBtn>
        : mode === "sale" ? <KBtn disabled={money < price} onClick={() => onBuy(id)}>{money >= price ? `Compra €${price}` : `Ti mancano €${Math.ceil(price - money)}`}</KBtn>
        : (
          <div style={{ display: "flex", flexDirection: "column", gap: 13, fontSize: 18, lineHeight: 1.25 }}>
            <span>Vuole una tua pedina di riserva da almeno €{barterNeed(id)}, oppure {need} biglietti.</span>
            {givers.map(g => (
              <KBtn key={g} size="small" onClick={() => onBarterToken(g, id)}><Pedina id={g} size={24} />Dai {TOKENS[g].name} (€{barterValue(g)})</KBtn>
            ))}
            <KBtn size="small" kind="plain" disabled={tickets < need} onClick={() => onBarterTickets(id)}>{tickets < need ? `Hai solo ${tickets} ${tickets === 1 ? "biglietto" : "biglietti"}` : `Dai ${need} biglietti`}</KBtn>
          </div>
        )}
    </section>
  );
}

export function PedinaroDesk({ visit, line, tokens, onLeave, ...deal }) {
  const { shown, skip } = useTyped(line);
  const offers = [visit.sale && { id: visit.sale.id, mode: "sale" }, visit.barter && { id: visit.barter.id, mode: "barter" }].filter(Boolean);

  return (
    <KScreen width={1000}>
      <section onClick={skip} aria-label="Il Pedinaro" className="k-paper k-talk k-drop">
        <StagePortrait spriteId={hasAsset("spr-pedinaro") ? "spr-pedinaro" : null} accent="#5a4aa8" icon={<Pedina id="ottone" size={96} />} />
        <div style={{ minWidth: 0 }}>
          <div className="k-spread" style={{ marginBottom: 12, paddingBottom: 10, borderBottom: "2px dashed #98865f" }}>
            <h2>Il Pedinaro</h2>
            <span className="k-row" style={{ gap: 7, fontSize: 18 }}>Le tue {tokens.pouch.length}/{POUCH_SIZE}
              {tokens.pouch.map(id => <Pedina key={id} id={id} size={32} />)}
              <KBtn size="small" kind="plain" onClick={onLeave} style={{ marginLeft: 12 }}>Esci</KBtn></span>
          </div>
          <p className="k-line"><Typed shown={shown} text={line} /></p>
        </div>
      </section>
      <KRuling>Oggi sul banco</KRuling>
      {offers.length ? (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${offers.length}, minmax(0,1fr))`, gap: 28, alignItems: "start" }}>
          {offers.map((o, i) => <Offer key={o.id} {...o} i={i} visit={visit} tokens={tokens} {...deal} />)}
        </div>
      ) : <div style={{ textAlign: "center", fontSize: 20 }}>Il banco è vuoto: hai già tutte le sue pedine.</div>}
      <div className="k-note" style={{ fontSize: 17, textAlign: "center", paddingBottom: 8 }}>Per usare una pedina nuova trascinala sulla mappa.</div>
    </KScreen>
  );
}
