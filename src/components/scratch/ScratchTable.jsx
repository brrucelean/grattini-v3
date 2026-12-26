import { memo, useCallback } from "react";
import { GRATTATORE_DEFS } from "../../data/items.js";
import { SETTE_PRIZES, ticketGuide } from "../../data/cards.js";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { readNail } from "../NailMeter.jsx";
import { ReceiptPaper } from "../shell/LogColumn.jsx";
import { VolumeControl } from "../shell/VolumeControl.jsx";
import "../kit/kit.css";
import "./table.css";

// ─── TAVOLO DA GRATTATA ─────────────────────────────────────────
// Panno verde: a sinistra le regole del biglietto e l'unghia in uso, al
// centro il gioco, a destra avvisi, grattatori e scontrino.
// Nessuno stato nuovo: player e log arrivano da scratchlite.

// Quante caselle regge ancora l'unghia prima di peggiorare.
function NailInUse({ player, card }) {
  const nail = player.nails[player.activeNail];
  if (!nail) return null;
  const m = readNail(nail);
  const tool = player.equippedGrattatore;
  const threshold = card.tier >= 4 ? 2 : card.tier >= 3 ? 3 : 4;
  const left = Math.max(1, threshold - Number(!!player.fastNailDegradeMeta) - (nail.scratchCount || 0));
  const say = card.id==="labirinto" ? "Peggiora se trovi un teschio."
    : card.id==="grattaCombina" ? "Le coppie non consumano l’unghia."
    : card.id==="mappaTesor0" ? "Peggiora se trovi una bomba."
    : tool ? `Usi ${tool.name}: l'unghia non si consuma.`
    : player.grattaMania ? "Ogni casella logora un dito a caso."
    : m.isDead ? "È morta: non gratta."
    : nail.implant ? `Impianto: ${nail.implantUses ?? 0} usi rimasti.`
    : `Peggiora tra ${left} ${left === 1 ? "casella" : "caselle"}.`;
  return (
    <section className="k-plate" aria-label="Unghia in uso" style={{ display: "grid", gridTemplateColumns: "58px minmax(0,1fr)", gap: 14, alignItems: "center", padding: "12px 14px" }}>
      <span style={{ width: 58, height: 58, display: "grid", placeItems: "center", background: "#161d38", boxShadow: `inset 0 0 0 3px ${m.col}` }}>
        <Asset id={nail.implant ? null : `nail-${nail.state}`} emoji={m.visual?.emoji || "🖐"} size={46} pixel={false} />
      </span>
      <span>
        <span style={{ display: "block", fontSize: 20, lineHeight: 1.1, color: m.col }}>{m.info.label}</span>
        <span style={{ display: "block", fontSize: 17, lineHeight: 1.18, marginTop: 3 }}>{say}</span>
      </span>
    </section>
  );
}

function RuleRailImpl({ card, player }) {
  const guide = ticketGuide(card);
  return (
    <aside className="st-rail" aria-label="Come si vince">
      <section className="k-sheet st-rule k-drop">
        <h2>Come si vince</h2>
        <p>{guide.how}</p>
        {guide.risk && <p className="is-risk">{guide.risk}</p>}
        {card.id === "setteEMezzo" && (
          <div className="st-values">
            <b>A</b><span>vale 1</span>
            <b>2-7</b><span>il loro numero</span>
            <b>J Q K</b><span>valgono ½</span>
            <b>€{SETTE_PRIZES.beat}</b><span>se batti il Banco</span>
            <b>€{SETTE_PRIZES.exact}</b><span>se fai 7½ esatto</span>
          </div>
        )}
      </section>
      <NailInUse player={player} card={card} />
    </aside>
  );
}
export const RuleRail = memo(RuleRailImpl);

function ToolTrayImpl({ player, onEquipGrattatore, bare = false }) {
  const tools = player.grattatori || [];
  const body = tools.length === 0 ? (
    <div className="k-note" style={{ fontSize: 17 }}>Nessuno: gratti con l'unghia. Si comprano dal tabaccaio.</div>
  ) : (
    <div className="st-tools">
      {tools.map((g, idx) => {
        const def = GRATTATORE_DEFS[g.id];
        const inHand = player.equippedGrattatore?.inventoryIdx === idx;
        const uses = g.usesLeft || 0;
        return (
          <Tooltip key={idx} text={`${g.name}\n${g.desc || def?.desc || ""}\n${inHand ? "Clicca per posarlo" : "Clicca per usarlo al posto dell'unghia"}`}>
            <button type="button" className="st-tool k-tilt k-foil" data-tilt="" data-audio="item" data-tool={g.id} onClick={() => onEquipGrattatore?.(idx)}
              aria-pressed={inHand} aria-label={`${g.name}, ${uses} usi, ${inHand ? "in mano" : "nello zaino"}`}>
              <Asset id={`item-${g.id}`} emoji={g.emoji} size={40} />
              <span className="nm">{g.name}</span>
              <span className="us">{inHand ? "IN MANO" : `${uses > 90 ? "∞" : uses} ${uses === 1 ? "uso" : "usi"}`}</span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
  if (bare) return body;
  return (
    <section aria-label="Grattatori" className="st-tray">
      <span className="k-label">Grattatori</span>
      {body}
    </section>
  );
}
export const ToolTray = memo(ToolTrayImpl);

export const Receipt = ReceiptPaper;

// setGameHost: ScratchCardView disegna qui (portal) gli avvisi del biglietto,
// così il biglietto non cambia mai misura.
export function RightRail({ player, onEquipGrattatore, log, setGameHost, children }) {
  const hostRef = useCallback((el) => setGameHost?.(el), [setGameHost]);
  return (
    <aside className="st-rail" aria-label="Avvisi e attrezzi">
      <div ref={hostRef} style={{ display: "contents" }} />
      {children}
      <ToolTray player={player} onEquipGrattatore={onEquipGrattatore} />
      <div style={{ flex: "1 1 0", minHeight: 90, display: "flex", flexDirection: "column", overflow: "hidden" }}><Receipt log={log} /></div>
    </aside>
  );
}

// ── Barra in alto: biglietto, unghie, soldi ──
export function TableTopBar({ title, nails, activeNail, money, children }) {
  return (
    <header className="st-bar">
      <h1>{title}</h1>
      <span style={{ flex: 1 }} />
      {children}
      <VolumeControl compact />
      <div role="list" aria-label="Unghie" style={{ display: "flex", gap: 7, alignItems: "center" }}>
        {nails.map((n, i) => <NailChip key={i} n={n} i={i} active={i === activeNail} />)}
      </div>
      <span aria-label={`Soldi: ${fmtMoney(money)} euro`} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 28, color: "#ffcf38" }}>
        <Asset id="hud-soldi" emoji="💰" size={26} />€{fmtMoney(money)}
      </span>
    </header>
  );
}

function NailChip({ n, i, active }) {
  const m = readNail(n);
  const col = m.off ? m.off.borderCol : m.col;
  return (
    <Tooltip text={`Dito ${i + 1}: ${m.info.label}${active ? ", in uso" : ""}`} color={col}>
      <span role="listitem" aria-label={`Dito ${i + 1}, ${m.info.label}${active ? ", in uso" : ""}`} style={{
        position: "relative", width: active ? 44 : 34, height: active ? 44 : 34, display: "grid", placeItems: "center",
        opacity: m.isDead ? 0.5 : 1, background: "#161d38",
        boxShadow: active ? `inset 0 0 0 3px ${col}, 0 0 0 2px #fff1ca` : `inset 0 0 0 2px ${col}`,
      }}>
        <Asset id={n.implant ? null : `nail-${n.state}`} emoji={m.visual?.emoji || "🖐"} size={active ? 34 : 26} pixel={false} />
        {m.glyph && <span aria-hidden style={{ position: "absolute", right: 2, top: 1, fontSize: 14, color: col, lineHeight: 1 }}>{m.glyph}</span>}
      </span>
    </Tooltip>
  );
}
