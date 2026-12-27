import { remainingWear,ticketWear } from "../../utils/wear.js";
import { WearMeter } from "../WearMeter.jsx";
import { memo, useState } from "react";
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

// I cinque pulsanti appartengono alla stessa mano. Ipotetiche dita extra
// conservano gli indici originali della partita e la propria barra.
const joints=[
  [30,132,-29,33,66],[47,50,-7,31,104],[80,25,0,33,128],
  [114,41,5,31,114],[145,74,10,27,90],
];
const fingerNames=["Pollice","Indice","Medio","Anulare","Mignolo"];
function Hand({nails,active,locked,select,combat,fast}) {
  const [inspected,inspect]=useState(null);
  const i=inspected??active,n=nails[i];
  const info=NAIL_INFO[n.state], visual=getNailVisual(n);
  const implant=CHIRURGO_IMPLANT_IDS.has(n.implant)?CHIRURGO_SLOTS[n.implant]:null;
  return <section className="hand97" aria-label="Mano destra">
    <div className="hand-print">
      <svg viewBox="0 0 178 264" aria-hidden="true" shapeRendering="crispEdges">
        <path stroke="#261a29" strokeWidth="4" fill="#b76147" d="M39 130L143 136 160 146 159 176 146 212 130 237V264H55V229L19 189 7 164Z"/>
        <path fill="#e89970" d="M42 130 142 136 151 146 149 175 136 207 124 228V263H59V225L24 187 11 161Z"/>
        <path fill="#ffbf8d" d="M39 146 83 165 44 156 61 184 29 167 20 153Z"/>
        <path fill="#c27352" d="M79 161 85 160 88 215ZM120 155 127 154 107 220ZM39 184 77 219 56 204ZM60 239 122 236 84 242ZM61 247 113 244 73 250Z"/>
        <path fill="#202238" d="M43 235H137V264H43Z"/><path fill="#8a3c2a" d="M46 239H134V264H46Z"/>
        <path stroke="#e29b5d" strokeWidth="2" strokeDasharray="4 3" d="M47 245H134"/>
        <circle cx="119" cy="254" r="6" fill="#42242c"/><circle cx="118" cy="253" r="4" fill="#ffbd4f"/>
      </svg>
      {joints.map(([x,y,a,w,h],j)=>{
        const digit=nails[j], chosen=j===active;
        return <button type="button" className="digit97" key={j} aria-label={fingerNames[j]+" · "+NAIL_INFO[digit.state].label}
          aria-pressed={chosen} aria-disabled={locked||digit.state==="morta"}
          style={{left:x/178*100+"%",top:y/264*100+"%",width:w/178*100+"%",height:h/264*100+"%",rotate:a+"deg"}}
          data-audio="nail" data-audio-variant={j} onPointerEnter={()=>inspect(j)} onPointerLeave={()=>inspect(null)}
          onFocus={()=>inspect(j)} onBlur={()=>inspect(null)}
          onClick={()=>{if(!locked&&!chosen&&digit.state!=="morta")select(j)}}>
          <span><Asset id={"nail-"+digit.state} size="100%"/></span>
          <b>{j+1}</b>
        </button>
      })}
    </div>
    <Tooltip text={tipFor(n,info,implant,readNail(n))}>
      <div className="digit-info">
        <small>{fingerNames[i]} · {i===active?"IN USO":"DITO "+(i+1)}</small>
        <strong style={{color:n.state==="morta"?"#ad9aaa":n.state==="unghiaNera"?"#c5c6e4":info.color}}>{implant?.label||info.label}</strong>
        <span>{PAYS_SHORT[n.state]||"premio ×"+info.mult}</span>
        {implant?<NailSlotBar nail={n} chirurgo={implant}/>:<NailTierBar nail={n}/>}
        {n.implant && <span>{visual?.emoji} {ALL_IMPLANTS_META.find(a=>a.id===n.implant)?.name}</span>}
        {(n.cremaHP>0||n.smalto>0)&&<span>Protezione ×{(n.cremaHP||0)+(n.smalto||0)}</span>}
      </div>
    </Tooltip>
    {!combat && !implant && n.state!=="morta" && <div className="wear-guide"><small>GRATTATE RIMASTE</small>
      {[1,3,4].map(t=><div key={t}><span>{t===1?"Livello 1–2":"Livello "+t}</span><b>{remainingWear(n,ticketWear(t,fast),true)}</b></div>)}
    </div>}
  </section>;
}

function NailRailImpl({ fast, nails, activeNail, onSelectNail, locked = false, equippedGrattatore = null, wearMode }) {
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
      {nails.length===5 && groups.length===1 && groups[0].key==="dx" ?
        <Hand combat={!!wearMode} fast={fast} nails={nails} active={activeNail} locked={locked} select={onSelectNail}/> :
      <div className={`sh-fingers${dense ? " is-dense" : ""}`}>
        {groups.map(g => (
          <div key={g.key + g.items[0]} role="group" aria-label={GROUP_LABEL[g.key] || g.key} style={{ display: "contents" }}>
            {showGroups && <span className="k-note" style={{ marginTop: 2 }}>{GROUP_LABEL[g.key] || g.key}</span>}
            {g.items.map(i => (
              <FingerRow key={i} n={nails[i]} i={i} active={i === activeNail} locked={locked} dense={dense} onSelect={onSelectNail} />
            ))}
          </div>
        ))}
      </div>}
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
