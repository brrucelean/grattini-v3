import { useState } from "react";
import { CARD_TYPES } from "../data/cards.js";
import { TicketThumb } from "./TicketThumb.jsx";
import "./title.css";
import { ACHIEVEMENTS } from "../data/achievements.js";
import { CEDOLE } from "../data/biomes.js";
import { RELIC_DEFS } from "../data/items.js";
import { TOKENS } from "../data/tokens.js";
import { FONT } from "../data/theme.js";

const META_CARDS = [
  { key:"trophies", label:"TROFEI", path:"M3 1h10v2h3v5h-2v2h-3v1H9v2h3v2H4v-2h3v-2H5v-1H2V8H0V3h3zM2 5v2h1v1h1V5zm10 0v3h1V7h1V5z" },
  { key:"relics", label:"RELIQUIE", path:"M3 2h10v2h2v2h1v2h-2v2h-2v2h-2v2H9v1H7v-1H6v-2H4v-2H2V8H0V6h1V4h2zm2 2v2H3v2h3V6h2V4z" },
  { key:"stats", label:"STATISTICHE", path:"M1 8h3v6H1zm5-4h3v10H6zm5-3h3v13h-3z" },
  { key:"tokens", label:"PEDINE", path:"M5 0h6v2h2v2h2v8h-2v2h-2v2H5v-2H3v-2H1V4h2V2h2zm0 4v8h6V7H8v2h1v1H7V6h4V4z" },
];

// Si sfogliano i tipi di carta, senza generare premi o consumare la sequenza della run.
function Fan() {
  const [index, setIndex] = useState(2);
  const n = CARD_TYPES.length;
  const step = delta => setIndex(i => (i + delta + n) % n);
  return (
    <section className="tm-fan" aria-label="Collezione biglietti">
      <div className="tm-stack">
        {[2,1,0].map(offset => {
          const card = CARD_TYPES[(index + offset) % n];
          return <button key={card.id} className={`tm-card pos-${offset}`} data-tilt={offset ? undefined : ""}
            tabIndex={offset ? -1 : 0} aria-hidden={!!offset} aria-label={card.name + ". Sfoglia il prossimo biglietto"}
            type="button" onClick={()=>step(offset || 1)} data-audio="card">
            <span className="tm-face k-tilt k-foil" style={{ "--deg": 12 }}><TicketThumb card={card} width="100%" /></span>
          </button>;
        })}
      </div>
      <div className="tm-pager">
        <button type="button" aria-label="Biglietto precedente" onClick={()=>step(-1)}>◀</button>
        <span aria-live="polite">{CARD_TYPES[index].name} &nbsp; {String(index+1).padStart(2,"0")}/{n}</span>
        <button type="button" aria-label="Biglietto successivo" onClick={()=>step(1)}>▶</button>
      </div>
    </section>
  );
}

export function TitleScreen({
  onStart,
  activeCedola,
  onRemoveCedola,
  achievements,
  discoveredRelics,
  discoveredTokens,
  allTimeStats,
  onOpenTrophies,
  onOpenReliquie,
  onOpenStats,
  onOpenPedine,
  onOpenSettings,
}) {
  const cedola = CEDOLE.find(c => c.id === activeCedola);
  const counts = {
    trophies: [Object.keys(achievements || {}).length, ACHIEVEMENTS.length],
    relics: [(discoveredRelics || []).length, Object.keys(RELIC_DEFS).length],
    stats: [allTimeStats?.totalWins || 0, allTimeStats?.totalRuns || 0],
    tokens: [(discoveredTokens || []).length, Object.keys(TOKENS).length],
  };
  const actions = {
    trophies:onOpenTrophies,
    relics:onOpenReliquie,
    stats:onOpenStats,
    tokens:onOpenPedine,
  };

  return (
    <main className="tm" style={{fontFamily:FONT}} aria-label="Grattini">
      <header className="tm-rail">
        <span><b>T</b> TABACCHI CLANDESTINI</span>
        <span>RICEVITORIA DELLA FORTUNA</span>
        <button type="button" onClick={onOpenSettings} aria-label="Impostazioni e azzeramento progressi">IMPOSTAZIONI</button>
      </header>
      <div className="tm-main">
        <section className="tm-hero">
          <div className="tm-stamp">APERTO 24 ORE</div>
          <h1 aria-label="Grattini">
            <svg viewBox="0 0 640 160" aria-hidden="true">
              {[["#080f20",13,11],["#f73b23",9,7],["#ffcf38",5,3],["#fff0c1",0,0]].map(([fill,x,y])=>
                <text key={fill} x={x+12} y={y+121} fontSize="158" textLength="600" lengthAdjust="spacingAndGlyphs"
                  fill={fill} stroke={x === 13 ? "#080f20" : fill} strokeWidth={x === 13 ? 12 : 2}
                  strokeLinejoin="bevel">GRATTINI</text>)}
            </svg>
          </h1>
          <p>Cinque unghie, quattro quartieri e nemmeno un euro.</p>
          <button type="button" className="tm-play" onClick={onStart}>INIZIA <span>▶</span></button>
          {cedola && <div className="tm-coupon">
            <strong>CEDOLA ATTIVA · {cedola.name}</strong> + {cedola.pro} / − {cedola.contro}
            <button type="button" onClick={onRemoveCedola}>RIMUOVI</button>
          </div>}
        </section>
        <Fan/>
      </div>
      <nav className="tm-stubs" aria-label="Archivio">
        {META_CARDS.map(({key,label,path})=>{
          const [current, total] = counts[key];
          const value = key === "stats" ? Math.round(current / (total || 1) * 100) + "% VINTE" : current + " / " + total;
          return <button type="button" key={key} onClick={actions[key]}>
            <svg width="26" height="26" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" fillRule="evenodd"><path d={path}/></svg>
            {label}<span>{value}</span>
          </button>
        })}
      </nav>
      <footer>SPAZIO PER COMINCIARE &nbsp; · &nbsp; I PROGRESSI RESTANO SU QUESTO DISPOSITIVO</footer>
    </main>
  );
}
