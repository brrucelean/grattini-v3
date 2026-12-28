import { Asset } from "../Asset.jsx";
import { MkButton, MkScreen, MkTitle } from "./mapKit.jsx";
import { fmtMoney } from "../../utils/money.js";
import { KScreen } from "../kit/Kit.jsx";
import { CastPortrait } from "../cast/CastPortrait.jsx";
import { finalQuote, pactRows } from "../../utils/lastReceipt.js";
import "./lastReceipt.css";
import {ShareStory} from "./ShareStory.jsx";

// ─── FINE PARTITA E CEDOLE ──────────────────────────────────────
// Lo scontrino di fine run e i contratti del Broker, su carta termica.

const euro = (n) => `€${fmtMoney(n || 0)}`;

function Ledger({ rows }) {
  return (
    <div className="k-ledger">
      {rows.map(([label, val]) => <div key={label} style={{paddingBlock:4}}><span>{label}</span><b>{val}</b></div>)}
    </div>
  );
}

export function GameOverDesk({ gameStats: s, player, district, boss, onRetry, onTrophies }) {
  const peak=Math.max(player.peakMoney||0,s.balance||0,s.openingMoney||0);
  const pact=player.lastPact;
  const last=player.grattedCards?.at(-1);
  const cause=player?.sealFatal?"Il sigillo ha preso l’ultima unghia.":pact?.ended?"La GrattaMania ha preso l’ultima unghia.":"Hai consumato l’ultima unghia.";
  return (
    <KScreen className="closing-desk" width={1110}>
      <div className="closing-layout">
        <section className="closing-story" aria-label="Fine della partita">
          <div className="k-label">{district}{boss && !pact?.ended ? " · "+boss : ""}</div>
          <h2>Fine corsa</h2>
          <p>{cause}</p>
          <div className="closing-carmelo">
            <CastPortrait id="vecchio" size="100%" />
          </div>
          <div className="k-label">Nonno Carmelo</div>
          <blockquote>«{finalQuote(player,s)}»</blockquote>
        </section>

        <section className="closing-printer" aria-label="Scontrino finale">
          <div className="k-paper closing-roll">
            <header><span>SCONTRINO FINALE</span><span className="closing-stamp">PICCO {euro(peak)}</span></header>
            {player.peakAt && <div className="closing-peak">Hai toccato il picco qui<br/><b>{player.peakAt}</b></div>}
            {pact && <div className="closing-pact">
              <h3>{pact.seal?(pact.ended?"Sigillo fatale":"Ultimo sigillo"):pact.ended?"Patto fatale":"Ultimo patto"}{pact.name && " · "+pact.name}</h3>
              <Ledger rows={pactRows(pact)} />
            </div>}
            {!pact && last && <div className="closing-pact">
              <h3>Ultimo biglietto registrato</h3>
              <Ledger rows={[[last.name,euro(last.prize)]]} />
            </div>}
            <div className="closing-accounts">
              <Ledger rows={[
                ["Biglietti grattati", s.cardsScratched], ["Vincenti", s.scratchWins || 0], ["Perdenti", s.scratchLosses || 0],
                ["Miglior premio", euro(s.bestPrize)], ["Guadagnato", euro(s.moneyEarned)], ["Speso", euro(s.moneySpent)],
                ["Prestiti ricevuti", euro(s.borrowed)], ["Rimborsi e riscatti", euro(s.repaid)],
              ]} />
              <Ledger rows={[
                ["Tappe visitate", s.nodesVisited], ["Duelli vinti", s.combatsWon || 0], ["Duelli persi", s.combatsLost || 0],
                ["Combo", s.combosFired || 0], ["Giri di slot", s.slotPlays || 0], ["Sogni", s.dreamsHad || 0],
                ["Saldo iniziale", euro(s.openingMoney)], ["Saldo finale", euro(s.balance)],
              ]} />
            </div>
            <div className="closing-code" aria-hidden="true"/>
          </div>
        </section>
      </div>
      <div className="k-row closing-actions">
        <MkButton size="big" onClick={onRetry}>Torna al banco</MkButton>
        <ShareStory stats={s} peak={peak} district={district} cause={cause}/>
        <MkButton size="big" kind="secondary" onClick={onTrophies}>Trofei</MkButton>
      </div>
    </KScreen>
  );
}

// La vittoria resta una tessera da grattare: canvas, ref e gestori arrivano
// da scratchlite.
function LastCrown(){
  return <svg className="win-crown" aria-hidden="true" viewBox="0 0 256 106" shapeRendering="crispEdges">
    <g fill="#fae192">
      {[0,1].map(side=><g key={side} transform={side?"translate(256 0) scale(-1 1)":undefined}>
        <path d="M43 32h3v7h6v3h-6v8h-3v-8h-7v-3h7zm23-20h2v4h4v2h-4v5h-2v-5h-4v-2h4zM27 67h3v3h-3z"/>
        <path fill="#f3a448" d="M82 95h-9v-5h-9v-7h-7v-9h-5V61h4v8h6v7h5v6h7v5h9z"/>
        <path d="M64 74V63h5v10h4v6h-5v-5zm13 11V73h6v13zM56 77H43v-5h9v2h4zm10 12H54v-5h8v2h4z"/>
      </g>)}
    </g>
    <g stroke="#28182a" strokeWidth="4" strokeLinejoin="bevel">
      <path d="M92 78 79 31l29 18 20-34 20 34 29-18-13 47v12H92z" fill="#ec8936"/>
      <path d="M92 75h72v14H92z" fill="#ffdb6f"/>
      <path d="m128 40 11 15-11 16-11-16z" fill="#d33b39"/>
    </g>
    <path d="M86 39l9 28h7l-4-21zm24 14 18-30v10l-13 24zm60-13-8 26h-8l5-19zM95 77h66v4H95z" fill="#fff3ac"/>
    <path fill="#fb8b72" d="m128 44-7 11 7 3z"/>
    {[79,128,177].map((x,i)=><rect key={x} x={x-5} y={i===1?4:21} width="10" height="10" fill="#fff7ac" stroke="#291628" strokeWidth="3"/>)}
  </svg>;
}

export function VictoryDesk({ balance, revealed, canvas, stats, bossName, biomeCount, onNewRun, onTrophies }) {
  const rank=balance>=10000?3:balance>=5000?2:1;
  const title=["","RE DEI GRATTINI","BANCO SALTATO","DIO DEI GRATTINI"][rank];
  return <KScreen className="closing-desk win-desk" width={1090}>
    <div className="win-layout" data-open={revealed} data-rank={rank}>
      <section className="win-ticket">
        <header><span>GRATTINI</span><span>ULTIMA ESTRAZIONE</span><span>0{biomeCount} / 0{biomeCount}</span></header>
        <LastCrown/>
        <div className="win-foil">
          {revealed && <div role="status"><h2>{title}</h2><small>CASSA FINALE</small><strong>{euro(balance)}</strong></div>}
          {!revealed && canvas}
        </div>
        <p>{revealed?"Ultimo rivale · "+bossName: "Gratta la lamina o premi spazio"}</p>
        <footer><span>RICEVITORIA</span><i className="closing-code"/><span>VITTORIA</span></footer>
      </section>
      {revealed && <section className="closing-printer" aria-label="Conti di fine partita">
        <div className="k-paper closing-roll">
          <header><span>RIEPILOGO</span><span className="closing-stamp">PAGATO</span></header>
          <Ledger rows={stats}/>
        </div>
      </section>}
    </div>
    {revealed && <div className="k-row closing-actions">
      <MkButton size="big" onClick={onNewRun}>Torna al banco</MkButton>
      <ShareStory stats={stats} title={title} balance={balance}/>
      <MkButton size="big" kind="secondary" onClick={onTrophies}>Trofei</MkButton>
    </div>}
  </KScreen>;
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
                <span>CEDOLA</span><Asset id={contractArt[c.id]} size={56}/><span>N° 0{i+1}</span>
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
