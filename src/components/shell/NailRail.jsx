import {fingerArt} from "../../assets/fingerArt.js";
import { remainingWear,ticketWear } from "../../utils/wear.js";
import {CARD_TYPES} from "../../data/cards.js";
import { forecast, WearMeter } from "../WearMeter.jsx";
import { memo, useState, useEffect, useId } from "react";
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

// Posizioni delle nocche sul dorso. Il pollice resta davanti al palmo.
const joints=[
  [48,119,-29,31,86],[57,43,-6,27,118],[91,24,0,28,136],
  [124,39,5,26,126],[152,72,10,22,101],
];
const fingerNames=["Pollice","Indice","Medio","Anulare","Mignolo"];
function Palm(){
  const ink=useId();
  return <svg viewBox="0 0 196 264" aria-hidden="true">
    <defs>
      <linearGradient id={ink}>
        {["#af5241","#ee956a","#ffc49a","#f1a37c","#de7657","#883535"].map((c,i)=><stop key={c} offset={[0,.13,.32,.6,.87,1][i]} stopColor={c}/>)}
      </linearGradient>
    </defs>
    <path stroke="#3b2027" strokeWidth="3" fill={"url(#"+ink+")"} d="M37 145L42 125Q50 112 71 122Q84 108 107 120Q127 113 140 134Q157 126 163 144L164 169Q164 195 140 228V258H66V227L33 187 26 162Z"/>
    <path fill={"url(#"+ink+")"} d="M38 138L40 120 67 114 75 119 76 108 105 109 107 119 110 112 138 117 140 136 144 129 163 131 163 160 42 167Z"/>
    <path fill="#ffdbad" opacity=".54" d="M44 130Q60 119 71 133L57 131 52 153ZM79 121Q89 112 103 124L93 127 92 179 85 146ZM112 126Q124 118 135 134L126 132 116 171Z"/>
    <path fill="#b45342" opacity=".46" d="M74 122Q72 145 87 197L71 149ZM109 120Q102 153 104 202L98 159ZM140 136L119 203 139 158ZM155 178L125 221 138 206ZM46 171L85 221 61 199Z"/>
    <path fill="none" stroke="#ad523c" strokeWidth="2" opacity=".45" d="M52 137l11 1m20-8h14m20 6 12 2m17 10 8 2m-80 68q26-7 58-1"/>
    <path fill="#281c2b" d="M53 224H150V262H53Z"/><path fill="#843428" d="M56 228H147V259H56Z"/>
    <path stroke="#e5a667" strokeWidth="2" strokeDasharray="5 3" d="M57 234H146M57 253H146"/>
    <circle cx="130" cy="245" r="8" fill="#381d25"/><circle cx="129" cy="243" r="6" fill="#cf8032"/><path fill="#ffe38a" d="M124 243v-4h7v2h-4v2z"/>
  </svg>;
}

function WearGuide({n,fast,tool,mania}) {
  const [preview,set]=useState(null);
  useEffect(()=>{
    const show=e=>set(e.target?.closest?.("[data-wear-card]")?.dataset.wearCard||null);
    const hide=()=>set(null);
    document.addEventListener("pointerover",show);
    document.addEventListener("focusin",show);
    document.addEventListener("pointerleave",hide);
    return ()=>{document.removeEventListener("pointerover",show);document.removeEventListener("focusin",show);document.removeEventListener("pointerleave",hide)};
  },[]);
  const card=CARD_TYPES.find(c=>c.id===preview);
  const examples=[["Poveraccio",1],["Puzzle",3],["Banco 13",4]];
  const f=forecast(n,card||CARD_TYPES[0],tool,mania,fast);
  return <div className="wear-guide" aria-live="polite">
    {f.note?<span>{f.note}</span>:card?<><small>{card.name}</small>
      <strong>{f.left===1?"Alla prossima casella":"Tra "+f.left+" caselle"}<br/>→ {f.target}</strong>
      <div className="wear-track">{Array.from({length:f.limit},(_,j)=><i key={j} className={j<f.left?"full":""}/>)}</div></>:<>
      <small>USURA PER BIGLIETTO</small>
      <span>Prossimo calo<br/><b>{f.target}</b></span>
      {examples.map(([label,t])=>{
        const count=remainingWear(n,ticketWear(t,fast),true);
        return <div key={label}><span>{label}</span><b>{count} {count===1?"casella":"caselle"}</b></div>
      })}
    </>}
  </div>;
}

function Hand({nails,groups,active,locked,select,combat,fast,tool,mania}) {
  const [inspected,inspect]=useState(null);
  const [browse,view]=useState(null);
  const selected=groups.find(g=>g.items.includes(active))||groups[0];
  const group=groups.find(g=>g.key===browse)||selected;
  const foot=group.key==="piede";
  const i=group.items.includes(inspected)?inspected:group.items.includes(active)?active:group.items[0],n=nails[i];
  const info=NAIL_INFO[n.state], visual=getNailVisual(n);
  const implant=CHIRURGO_IMPLANT_IDS.has(n.implant)?CHIRURGO_SLOTS[n.implant]:null;
  const name=idx=>foot?"Alluce":fingerNames[group.items.indexOf(idx)];
  return <section className="hand97" aria-label={GROUP_LABEL[group.key]}>
    {groups.length>1&&<div className="hand-switch">
      {groups.map(g=><button type="button" key={g.key} aria-label={GROUP_LABEL[g.key]} aria-pressed={g===group} data-active={g===selected}
        onClick={()=>{view(g.key);inspect(null)}}>{{dx:"Destra",sx:"Sinistra",piede:"Piede"}[g.key]}</button>)}
    </div>}
    <div className={foot?"foot-print":"hand-print"} data-side={group.key}>
      {!foot&&<Palm/>}
      {group.items.map((index,j)=>{
        const [x,y,a,w,h]=joints[j]||joints[0];
        const digit=nails[index],chosen=index===active;
        return <button type="button" className={foot?"toe97":"digit97"} key={index} aria-label={name(index)+" "+(index+1)+" · "+NAIL_INFO[digit.state].label}
          aria-pressed={chosen} aria-disabled={locked||digit.state==="morta"}
          style={foot?undefined:{left:x/196*100+"%",top:y/264*100+"%",width:w/196*100+"%",height:h/264*100+"%",rotate:a+"deg","--counter":-a+"deg"}}
          data-audio="nail" data-audio-variant={j} onPointerEnter={()=>inspect(index)} onPointerLeave={()=>inspect(null)}
          onFocus={()=>inspect(index)} onBlur={()=>inspect(null)}
          onClick={()=>{if(!locked&&!chosen&&digit.state!=="morta"){select(index);view(null)}}}>
          {foot?<span><Asset id={"nail-"+digit.state} size="100%" pixel={false}/></span>:
          <svg aria-hidden="true" viewBox="0 0 28 54" dangerouslySetInnerHTML={{__html:fingerArt(digit.state)}}/>}
          <b>{index+1}</b>
        </button>
      })}
    </div>
    <Tooltip text={tipFor(n,info,implant,readNail(n))}>
      <div className="digit-info">
        <small>{name(i)} · {i===active?"IN USO":"DITO "+(i+1)}</small>
        <strong style={{color:n.state==="morta"?"#ad9aaa":n.state==="unghiaNera"?"#c5c6e4":n.state==="piede"?"#ffbb87":info.color}}>{implant?.label||info.label}</strong>
        <span>{PAYS_SHORT[n.state]||"premio ×"+info.mult}</span>
        {implant?<NailSlotBar nail={n} chirurgo={implant}/>:<NailTierBar nail={n}/>}
        {n.implant && <span>{visual?.emoji} {ALL_IMPLANTS_META.find(a=>a.id===n.implant)?.name}</span>}
        {(n.cremaHP>0||n.smalto>0)&&<span>Protezione ×{(n.cremaHP||0)+(n.smalto||0)}</span>}
      </div>
    </Tooltip>
    {!combat && !implant && n.state!=="morta" && <WearGuide n={n} fast={fast} tool={tool} mania={mania}/>}
  </section>;
}

function NailRailImpl({ mania, fast, nails, activeNail, onSelectNail, locked = false, equippedGrattatore = null, wearMode }) {
  const alive = nails.filter(n => n.state !== "morta").length;

  // Raggruppa mantenendo l'indice originale (serve a onSelectNail).
  const groups = [];
  nails.forEach((n, i) => {
    const g = groupOf(n, i);
    let group=groups.find(a=>a.key===g);
    if(!group){group={key:g,items:[]};groups.push(group)}
    group.items.push(i);
  });
  return (
    <nav aria-label="Unghie" className="sh-rail">
      <header><span className="k-label">Le tue unghie</span><span style={{ fontSize: 18 }}>{alive}/{nails.length}</span></header>
      {wearMode && <WearMeter mode={wearMode} nails={nails} activeNail={activeNail}
        tool={wearMode==="combat" ? equippedGrattatore : null} />}
      <Hand key={groupOf(nails[activeNail],activeNail)} groups={groups} tool={equippedGrattatore} mania={mania}
        combat={!!wearMode} fast={fast} nails={nails} active={activeNail} locked={locked} select={onSelectNail}/>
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
