import {PixelIcon} from "../PixelIcon.jsx";
import { useEffect } from "react";
import { BIOMES, BOSS_MIN_MONEY } from "../../data/biomes.js";
import { Asset } from "../Asset.jsx";
import { Pedina } from "../map/Pedina.jsx";
import { TokenCard } from "../tokens/TokenCard.jsx";
import { Counter } from "../cast/Quinte.jsx";
import { KBtn, Typed, useTyped } from "../kit/Kit.jsx";
import "./tutorial.css";

// ─── LE ISTRUZIONI DI NONNO CARMELO — quattro pagine ─────────────
// La sua voce in alto, a sinistra un disegno con i pezzi veri del gioco, a
// destra quattro regole. Le regole sono verificate sul codice: docs/REGOLE.md.

const NAILS = [
  ["sana", "Sana", "tutto", "#7fe08f"], ["graffiata", "Graffiata", "tutto", "#ffcf38"],
  ["sanguinante", "Sanguina", "tutto", "#ffa94d"], ["marcia", "Marcia", "25%", "#ff7a5f"], ["morta", "Morta", "niente", "#8c97a8"],
];
function NailsArt() {
  return (
    <>
      <span className="k-label">Quanto ti paga un premio</span>
      <div className="tu-nails">
        {NAILS.map(([id, label, pays, tone]) => (
          <div key={id} style={{ "--tone": tone }}>
            <div className="pic"><Asset id={`nail-${id}`} emoji="💅" size={78} pixel={false} /></div>
            <div style={{ color: tone }}>{label}</div><div style={{ fontSize: 22 }}>{pays}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Asset id="nail-kawaii" emoji="💅" size={62} pixel={false} />
        <span style={{ fontSize: 19 }}><span style={{ color: "#ff9ed2" }}>Kawaii</span> paga il doppio. È la manicure più cara della locanda.</span>
      </div>
    </>
  );
}

const CARDS = [["combat-combattimento", "Attacco", "fa danno", "#a22d1c"], ["combat-difesa", "Parata", "difesa a tempo", "#2b4d9c"], ["combat-denaro", "Premio", "soldi se vinci", "#8a5a12"]];
function CombatArt() {
  return (
    <>
      <span className="k-label">Le carte che gratti</span>
      <div className="tu-cards">
        {CARDS.map(([asset, name, text, tone], i) => (
          <div key={name} className="k-sheet k-tilt k-foil k-deal" data-tilt="" style={{ "--tone": tone, "--i": i + 3 }}>
            <PixelIcon kind={["sword","shield","coin"][i]} size={78} /><b>{name}</b>{text}
          </div>
        ))}
      </div>
      <span className="k-label">Poi fermi il cursore</span>
      <div>
        <div className="tu-zone"><i /></div>
        <div className="k-spread" style={{ marginTop: 14 }}><span style={{ color: "#ff9c86" }}>Rosso: debole</span><span style={{ color: "#8fe6ad" }}>Verde: perfetto</span><span style={{ color: "#ffcf38" }}>Giallo: buono</span></div>
      </div>
    </>
  );
}

const PATH = [["spr-tabaccaio", "Compri"], ["spr-ladro", "Combatti"], ["spr-locanda", "Ti curi"], ["spr-evento", "Rischi"], ["spr-boss", "Boss"]];
function MapArt() {
  return (
    <>
      <span className="k-label">Una tappa per colonna</span>
      <div className="tu-path">
        {PATH.map(([sprite, label], i) => (
          <div key={label}><div className={`pic${i === 4 ? " is-boss" : ""}`}><Asset id={sprite} emoji="?" size={66} /></div>{label}</div>
        ))}
      </div>
      <span className="k-label">Quanti soldi devi mostrare al boss</span>
      <div className="tu-doors">
        {BIOMES.map(b => <div key={b.id} className="k-sheet"><b>€{BOSS_MIN_MONEY[b.boss]}</b>{b.boss}</div>)}
      </div>
    </>
  );
}

function TokenArt() {
  return (
    <>
      <span className="k-label">Ogni pedina ha la sua scheda</span>
      <TokenCard id="ficheBlu" />
      <span className="k-label">Per strada ne trovi altre</span>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {["ottone", "monetaVicolo", "madreperla", "vhs", "specchietto", "santino"].map((id, i) => <span key={id} className="k-sway" style={{ "--i": i }}><Pedina id={id} size={56} /></span>)}
      </div>
    </>
  );
}

const PAGES = [
  {
    tab: "Le dita", title: "Cinque unghie, cinque vite", tone: "#1f7a52", Art: NailsArt,
    voice: "Quando sei entrato ti ho contato le dita. Avevi ancora tutte le unghie.",
    rules: [
      "Hai 5 unghie. Se muoiono tutte, hai perso.",
      "Ogni casella consuma una tacca. Dopo 4, 3 o 2 tacche l’unghia peggiora.",
      "Se un'unghia muore passi alla prossima, e il biglietto continua.",
      "Ti regalo un Bottone. Selezionalo tra i grattatori per salvare le unghie. Vale un biglietto.",
    ],
  },
  {
    tab: "Il duello", title: "Tre carte per turno", tone: "#c42f1f", Art: CombatArt,
    voice: "Al primo che ti dice «dammi la mano», guarda cosa tiene nell’altra.",
    rules: [
      "Porta a zero la vita del nemico prima di finire le unghie.",
      "Contro i boss le carte restano sul tavolo finché le giochi tutte e 9. Ogni 3 carte con lo stesso dito, l’unghia peggiora.",
      "Leggi le mosse del rivale. Gioca Carica e poi Affondo per 12 danni extra. La lamina verde indica un bonus.",
      "Parata a tempo. Nel verde pari e contrattacchi, nel rosso il colpo passa.",
    ],
  },
  {
    tab: "La strada", title: "Quattro quartieri, quattro boss", tone: "#a8530c", Art: MapArt,
    voice: "Quattro quartieri. A ogni porta ti fanno aprire il portafoglio.",
    rules: [
      "Scegli una tappa per colonna. Prima di entrare puoi grattare fino a 3 biglietti.",
      "Il boss ti fa entrare solo se hai abbastanza soldi. Non te li prende.",
      "Se ne hai meno, torni all'inizio della mappa con soldi e biglietti.",
      "Finisci un biglietto da almeno €5 per ottenere Taglio. Puoi spostare la prima mossa del prossimo boss in fondo.",
    ],
  },
  {
    tab: "La pedina", title: "Il gettone che cammina per te", tone: "#5a4aa8", Art: TokenArt,
    voice: "Questo gettone era del telefono qui fuori. Il telefono l’hanno tolto. Lui sa ancora la strada.",
    rules: [
      "La pedina ti rappresenta sulla mappa. Cliccala per leggere la scheda.",
      "Ognuna ha un vantaggio e quasi sempre un difetto.",
      "Parti con 3 posti. Puoi arrivare a 5 e poi a 10. Usi una pedina alla volta.",
      "La cambi solo sulla mappa, prima di scegliere la tappa.",
    ],
  },
];

export function TutorialDesk({ page, onPage, onDone }) {
  const ch = PAGES[page] || PAGES[0];
  const { shown, skip } = useTyped(ch.voice);
  const last = page === PAGES.length - 1;

  // ← → per sfogliare
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); onDone(); }
      if (e.key === "ArrowRight") { e.preventDefault(); last ? onDone() : onPage(page + 1); }
      if (e.key === "ArrowLeft" && page > 0) { e.preventDefault(); onPage(page - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, last, onPage, onDone]);

  const { Art } = ch;
  return (
    <div className="k-felt tu">
      <div className="k-column" style={{ "--w": "1120px" }}>
        <Counter id="vecchio" label="Nonno Carmelo" onSkip={skip}>
            <div><h2 style={{ marginBottom: 8 }}>Nonno Carmelo</h2><p className="k-line" style={{ fontSize: 22 }}><Typed shown={shown} text={ch.voice} /></p></div>
        </Counter>
        <article key={page} className="tu-book" aria-label={ch.title}>
          <section className="k-plate tu-art" aria-label="Disegno"><Art /></section>
          <section className="k-sheet tu-rules" aria-label="Regole">
            <h2>{ch.title}</h2>
            <ol>{ch.rules.map((rule, i) => <li key={i}><b>{i + 1}</b>{rule}</li>)}</ol>
          </section>
        </article>
        <footer className="k-spread" style={{ flexShrink: 0, paddingBottom: 10 }}>
          <KBtn kind="dark" onClick={onDone} style={{ minWidth: 170 }}>Chiudi · Esc</KBtn>
          <nav aria-label="Pagine" className="tu-tabs">
            {PAGES.map((p, i) => <button key={p.tab} type="button" onClick={() => onPage(i)} aria-current={i === page ? "step" : undefined}>{i + 1}. {p.tab}</button>)}
          </nav>
          <KBtn onClick={last ? onDone : () => onPage(page + 1)} style={{ minWidth: 170 }}>{last ? "Al banco" : "Avanti"}</KBtn>
        </footer>
      </div>
    </div>
  );
}
