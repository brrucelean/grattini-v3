import { WearMeter } from "../WearMeter.jsx";
import { memo } from "react";
import { NAIL_INFO } from "../../data/nails.js";
import { ALL_IMPLANTS_META, CHIRURGO_IMPLANT_IDS } from "../../data/items.js";
import { getNailVisual } from "../../utils/nail.js";
import { Tooltip } from "../Tooltip.jsx";
import { Asset } from "../Asset.jsx";
import { NailTierBar, NailSlotBar, readNail, CHIRURGO_SLOT_MAX } from "../NailMeter.jsx";
import "./shell.css";

// ─── NAIL RAIL — colonna sinistra della shell desktop (192 px) ───
// Unico posto dove si sceglie l'unghia. Modulare: il numero di dita cambia
// durante la run (5 di partenza, +5 della mano sinistra con la Doppia Mano,
// +1 piede) e ogni dito può cambiare natura (stati, kawaii, impianti,
// gettoni…). Ogni riga è un "dito" generico; la densità si adatta al numero.

const CHIRURGO_SLOTS = {
  plastica: { max: CHIRURGO_SLOT_MAX.plastica, color: "#44ddee", label: "Plastica" },
  ferro:    { max: CHIRURGO_SLOT_MAX.ferro,    color: "#c0c0d0", label: "Ferro" },
  oro:      { max: CHIRURGO_SLOT_MAX.oro,      color: "#ffd700", label: "Oro" },
};

// Gruppo di appartenenza: `nail.hand` vince, altrimenti l'ordine in cui le
// dita vengono aggiunte oggi (0-4 destra, 5-9 sinistra, dal 10 il piede).
const GROUP_LABEL = { dx: "Mano destra", sx: "Mano sinistra", piede: "Piede" };
function groupOf(n, i) {
  if (n.hand) return n.hand;
  if (i < 5) return "dx";
  if (i < 10 && n.state !== "piede") return "sx";
  return "piede";
}

function tipFor(n, info, chirurgo, meter) {
  const lines = [];
  if (chirurgo) {
    lines.push(`${chirurgo.label}: ancora ${n.implantUses} biglietti su ${chirurgo.max}`);
    lines.push("Non si rovina, ma finiti gli usi muore.");
  } else if (n.state === "morta") {
    lines.push("Morta: non gratta più. La riportano in vita il Siero e la locanda.");
  } else {
    lines.push(`${info.label}: ${PAYS[n.state] || `i premi valgono ×${(info.mult || 0).toFixed(1)}`}`);
    lines.push(`Vita: ${meter.aliveTiers} su 5`);
    if (n.scratchCount) lines.push(`Grattate accumulate: ${n.scratchCount}. Cambiare dito non le azzera.`);
  }
  if (n.cremaHP > 0) lines.push(`🧴 Crema: ignora i prossimi ${n.cremaHP} danni`);
  if (n.smalto > 0) lines.push(`💅 Smalto: ignora i prossimi ${n.smalto} danni`);
  if (n.implant) {
    const imp = ALL_IMPLANTS_META.find(im => im.id === n.implant);
    if (imp) lines.push(`${imp.name}: ${imp.desc}`);
  }
  return lines.join("\n");
}

// Quanto paga: la cosa che conta quando scegli con quale dito grattare.
const PAYS = {
  kawaii: "i premi valgono doppio", sana: "premi pieni", graffiata: "premi pieni", sanguinante: "premi pieni",
  marcia: "prendi solo il 25% del premio",
};
const PAYS_SHORT = { kawaii: "premio ×2", sana: "premio pieno", graffiata: "premio pieno", sanguinante: "premio pieno", marcia: "premio 25%", morta: "non gratta" };

function FingerRow({ n, i, active, locked, dense, onSelect }) {
  const info = NAIL_INFO[n.state] || NAIL_INFO.sana;
  const visual = getNailVisual(n);
  const isDead = n.state === "morta";
  const meter = readNail(n);
  const col = meter.off ? meter.off.glyphCol : visual?.color || info.color;
  const chirurgo = !isDead && CHIRURGO_IMPLANT_IDS.has(n.implant) ? CHIRURGO_SLOTS[n.implant] : null;
  const canSwitch = !isDead && !active && !locked;
  const name = chirurgo ? chirurgo.label : info.label;
  const pays = chirurgo ? `${n.implantUses} su ${chirurgo.max} usi` : PAYS_SHORT[n.state] || `premio ×${(info.mult || 0).toFixed(1)}`;

  return (
    <Tooltip text={tipFor(n, info, chirurgo, meter)} color={col}>
      <button type="button" disabled={!canSwitch && !active} data-tilt={canSwitch ? "" : undefined}
        data-audio="nail" data-audio-variant={i}
        className={`sh-finger k-tilt${isDead ? " is-dead" : ""}`}
        onClick={canSwitch ? () => onSelect(i) : undefined}
        aria-pressed={active}
        aria-label={`Dito ${i + 1}: ${name}, ${pays}${active ? ", in uso" : ""}`}
        style={{ "--tone": col }}>
        <span className="pic"><Asset id={n.implant ? null : `nail-${n.state}`} emoji={visual?.emoji || "🖐"} size={dense ? 28 : 44} pixel={false} /></span>
        <span style={{ display: "grid", gap: dense ? 3 : 4, minWidth: 0 }}>
          <span className="nm">{name}</span>
          {!dense && <span className="mt">{pays}</span>}
          {chirurgo
            ? <NailSlotBar nail={n} chirurgo={chirurgo} size={dense ? "sm" : "md"} />
            : <NailTierBar nail={n} active={active} size={dense ? "sm" : "md"} />}
          {!dense && (n.smalto > 0 || n.cremaHP > 0) && (
            <span className="mt">{n.smalto > 0 && `💅 ${n.smalto}  `}{n.cremaHP > 0 && `🧴 ${n.cremaHP}`}</span>
          )}
        </span>
      </button>
    </Tooltip>
  );
}

function NailRailImpl({ nails, activeNail, onSelectNail, locked = false, equippedGrattatore = null, wearMode }) {
  const dense = nails.length > 6;
  const alive = nails.filter(n => n.state !== "morta").length;

  // Raggruppa mantenendo l'indice originale (serve a onSelectNail).
  const groups = [];
  nails.forEach((n, i) => {
    const g = groupOf(n, i);
    const last = groups[groups.length - 1];
    if (last && last.key === g) last.items.push(i); else groups.push({ key: g, items: [i] });
  });
  const showGroups = groups.length > 1;

  return (
    <nav aria-label="Unghie" className="sh-rail">
      <header><span className="k-label">Le tue unghie</span><span style={{ fontSize: 18 }}>{alive}/{nails.length}</span></header>
      {wearMode && <WearMeter mode={wearMode} nails={nails} activeNail={activeNail}
        tool={wearMode==="combat" ? equippedGrattatore : null} />}
      <div className={`sh-fingers${dense ? " is-dense" : ""}`}>
        {groups.map(g => (
          <div key={g.key + g.items[0]} role="group" aria-label={GROUP_LABEL[g.key] || g.key} style={{ display: "contents" }}>
            {showGroups && <span className="k-note" style={{ marginTop: 2 }}>{GROUP_LABEL[g.key] || g.key}</span>}
            {g.items.map(i => (
              <FingerRow key={i} n={nails[i]} i={i} active={i === activeNail} locked={locked} dense={dense} onSelect={onSelectNail} />
            ))}
          </div>
        ))}
      </div>
      {/* Grattatore equipaggiato: sostituisce l'unghia nel gesto */}
      {equippedGrattatore && (
        <Tooltip text={`${equippedGrattatore.name}\n${equippedGrattatore.desc}`} color="#6fdccb">
          <div style={{ margin: "0 12px 10px", padding: 9, background: "#081f24", boxShadow: "inset 0 0 0 2px #6fdccb", display: "grid", gridTemplateColumns: "34px minmax(0,1fr)", gap: 10, alignItems: "center" }}>
            <Asset id={`item-${equippedGrattatore.id}`} emoji={equippedGrattatore.emoji} size={34} />
            <span style={{ fontSize: 16, lineHeight: 1.1 }}>
              <span style={{ display: "block", color: "#6fdccb" }}>In mano</span>{equippedGrattatore.name}
            </span>
          </div>
        </Tooltip>
      )}
      <div className="sh-hint">{locked ? "Bloccate finché non finisci" : "Clicca per cambiare dito"}</div>
    </nav>
  );
}

export const NailRail = memo(NailRailImpl);
