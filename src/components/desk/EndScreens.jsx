import { Asset } from "../Asset.jsx";
import { MkButton, MkScreen, MkTitle } from "./mapKit.jsx";
import { fmtMoney } from "../../utils/money.js";
import { KRuling } from "../kit/Kit.jsx";

// ─── FINE PARTITA E CEDOLE ──────────────────────────────────────
// Lo scontrino di fine run e i contratti del Broker, su carta Serie 97.

const euro = (n) => `€${fmtMoney(n || 0)}`;

function Ledger({ rows }) {
  return (
    <div className="k-ledger">
      {rows.map(([label, val]) => <div key={label} style={{paddingBlock:4}}><span>{label}</span><b>{val}</b></div>)}
    </div>
  );
}

export function GameOverDesk({ gameStats: s, onRetry, onTrophies }) {
  return (
    <MkScreen width={820}>
      <MkTitle label="Ricevitoria 097 · Chiusura" title="Fine corsa" color="#ff6a50" sub="Hai consumato tutte le unghie. Senza unghie non si gratta." />
      <div className="k-paper k-tilt k-deal" data-tilt="" style={{ padding: "14px 44px 18px", "--deg": 3 }}>
        <div className="k-spread" style={{ borderBottom: "2px dashed #98865f", paddingBottom: 10, marginBottom: 8, fontSize: 24 }}>
          <span>SCONTRINO FINALE</span><span className="k-stamp">NON VINCENTE</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 44px" }}>
          <Ledger rows={[
            ["Biglietti grattati", s.cardsScratched], ["Vincenti", s.scratchWins || 0], ["Perdenti", s.scratchLosses || 0],
            ["Miglior premio", euro(s.bestPrize)], ["Guadagnato", euro(s.moneyEarned)], ["Speso", euro(s.moneySpent)],
            ["Prestiti ricevuti", euro(s.borrowed)], ["Rimborsi al Broker", euro(s.repaid)],
          ]} />
          <Ledger rows={[
            ["Tappe visitate", s.nodesVisited], ["Duelli vinti", s.combatsWon || 0], ["Duelli persi", s.combatsLost || 0],
            ["Combo", s.combosFired || 0], ["Giri di slot", s.slotPlays || 0], ["Sogni", s.dreamsHad || 0],
            ["Saldo iniziale", euro(s.openingMoney)], ["Saldo finale", euro(s.balance)],
          ]} />
        </div>
      </div>
      <div className="k-row" style={{ justifyContent: "center", gap: 20, paddingTop: 6 }}>
        <MkButton size="big" onClick={onRetry}>Riprova</MkButton>
        <MkButton size="big" kind="secondary" onClick={onTrophies}>Trofei</MkButton>
      </div>
    </MkScreen>
  );
}

// La vittoria resta una tessera da grattare: canvas, ref e gestori arrivano
// da scratchlite.
export function VictoryDesk({ revealed, canvas, stats, bossName, biomeCount, onNewRun, onTrophies }) {
  return (
    <MkScreen width={820}>
      <div className="k-paper" style={{ position: "relative", padding: "30px 40px", textAlign: "center", userSelect: "none" }}>
        <span className="k-stamp" style={{ marginBottom: 14 }}>Vittoria</span>
        <span style={{ display: "block", fontSize: 68, lineHeight: 1, letterSpacing: 2, color: "#e83927", textShadow: "3px 3px 0 #161d38" }}>SEI LUDOPATICO</span>
        <span style={{ display: "block", fontSize: 28, letterSpacing: 5, marginTop: 10 }}>COMPLIMENTI!</span>
        {!revealed && canvas}
      </div>
      {!revealed && <KRuling>Gratta la tessera o premi spazio</KRuling>}
      {revealed && <>
        <p style={{ margin: 0, textAlign: "center", fontSize: 19, lineHeight: 1.4, textWrap: "balance" }}>
          Hai battuto {bossName} e attraversato tutti e {biomeCount} i quartieri. Sei il Re dei Grattini, 'o capo d'Italia!
        </p>
        <div className="k-plate k-deal"><div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 14 }}>
          {stats.map(([label, val, color]) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div className="k-note">{label}</div><div style={{ fontSize: 28, lineHeight: 1.2, color }}>{val}</div>
            </div>
          ))}
        </div></div>
        <div className="k-row" style={{ justifyContent: "center", gap: 20 }}>
          <MkButton size="big" onClick={onNewRun}>Nuova partita</MkButton>
          <MkButton size="big" kind="secondary" onClick={onTrophies}>Trofei</MkButton>
        </div>
      </>}
    </MkScreen>
  );
}

const contractArt = {
  avanzocassa:"hud-soldi", polizzavita:"nail-kawaii", prestito:"item-moneta_oro",
  tacchino:"hud-grattino", scontofamiglia:"item-tesseraVIP", unghiadacciaio:"item-guantoFerro",
  grattarapido:"item-bullone", monopolio:"item-oro",
};

export function CedoleDesk({ offer, active, onPick, onRefuse }) {
  return (
    <MkScreen width={1080}>
      <MkTitle label="Il Broker ti offre un accordo" title="Scegli una cedola"
        sub="Vale dalla prossima partita e resta per sempre. Ti dà un vantaggio e ti toglie qualcosa." />
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(1, offer.length)}, minmax(0,1fr))`, gap: 26, alignItems: "stretch" }}>
        {offer.map((c, i) => (
          <div key={c.id} className="k-deal" style={{ "--i": i * 2, display: "grid" }}>
            <button type="button" className="k-sheet k-tilt k-foil k-contract" data-tilt="" data-audio="card" onClick={() => onPick(c)}>
              <span className="k-contract-head">
                <span>RIC. 097</span><Asset id={contractArt[c.id]} size={56}/><span>N° 0{i+1}</span>
              </span>
              <span style={{ fontSize: 25, lineHeight: 1.05 }}>{c.name}</span>
              <hr className="k-dash" style={{ width: "100%" }} />
              <span style={{ color: "#12634e" }}><b>GUADAGNI</b>{c.pro}</span>
              <span style={{ color: "#b32917" }}><b>PERDI</b>{c.contro}</span>
              <span className="k-btn is-small" style={{ width: "100%", marginTop: "auto" }}>Firma</span>
            </button>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, paddingTop: 6 }}>
        <MkButton kind="secondary" onClick={onRefuse}>Rifiuta tutto</MkButton>
        {active && <span className="k-note">Cedola attiva · {active.name}</span>}
      </div>
    </MkScreen>
  );
}
