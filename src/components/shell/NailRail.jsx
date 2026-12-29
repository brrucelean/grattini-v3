import { duelArmor } from "../../utils/nail.js";
import {NailIcon,nailLabel,wornImplant} from "./NailArt.jsx";
import {DealerHand,joints} from "./DealerHand.jsx";
import {sideGroups,usableDigit} from "../../utils/handSide.js";
import {CARD_TYPES} from "../../data/cards.js";
import { forecast, WearMeter } from "../WearMeter.jsx";
import { memo, useState, useEffect, useRef } from "react";
import { NAIL_INFO } from "../../data/nails.js";
import { CHIRURGO_IMPLANT_IDS } from "../../data/items.js";
import { getNailVisual } from "../../utils/nail.js";
import { Tooltip } from "../Tooltip.jsx";
import { Asset } from "../Asset.jsx";
import { NailTierBar, NailSlotBar, readNail, CHIRURGO_SLOT_MAX } from "../NailMeter.jsx";
import {rosette} from "../event/securityPrint.js";
import "../kit/foil.css";
import "./shell.css";

const benefits={
  bottone:"+20% · minimo +€1",ditale:"+20% · minimo +€1",bullone:"Evita 8 malus su 10",
  unghiaFinta:"Nessuna usura",plettro:"Premio ×2 · furtivo",moneta_argento:"Premio ×2",moneta_oro:"Premio ×4",
  discoRotto:"Scopri 2 caselle",chiaveOttone:"Liv. 3 e 4 · 2 caselle",
  gettoneLavaggio:"Cura le unghie vive",monetaCinese:"×5 e voli in Cina",guantoBoss:"Scudo contro i boss",
  coltelloAffilato:"Attacco +50%",fasciaPolso:"Zona blu ×2",guantoFerro:"1ª parata perfetta"
};

// ─── NAIL RAIL — colonna sinistra della shell desktop (192 px) ───
// Unico posto dove si sceglie l'unghia. Modulare: il numero di dita cambia
// durante la run (5 di partenza, +5 della mano sinistra con la Doppia Mano,
// +1 piede) e ogni dito può cambiare natura (stati, kawaii, impianti,
// gettoni…). Ogni riga è un "dito" generico; la densità si adatta al numero.

const CHIRURGO_SLOTS = {
  plastica: { max: CHIRURGO_SLOT_MAX.plastica, color: "#63acf6", label: "Plastica" },
  ferro:    { max: CHIRURGO_SLOT_MAX.ferro,    color: "#c0c0d0", label: "Ferro" },
  oro:      { max: CHIRURGO_SLOT_MAX.oro,      color: "#ffd700", label: "Oro" },
};

// Gruppo di appartenenza: `nail.hand` vince, altrimenti l'ordine in cui le
// dita vengono aggiunte oggi (0-4 destra, 5-9 sinistra, dal 10 il piede).
const GROUP_LABEL = { dx: "Mano destra", sx: "Mano sinistra", piede: "Piede" };
function tipFor(n, info, chirurgo, meter) {
  const lines = [];
  if(n.hand==="piede")lines.push("L’alluce regge il triplo delle grattate. I danni diretti non cambiano.");
  if (chirurgo) {
    lines.push(`${chirurgo.label}: ancora ${n.implantUses} biglietti su ${chirurgo.max}`);
    lines.push("In duello assorbe ancora "+duelArmor(n)+" danni, poi si rompe. A fine biglietti l’unghia muore.");
  } else if (wornImplant(n)) {
    lines.push(nailLabel(n),wornImplant(n).desc);
  } else if (n.state === "morta") {
    lines.push("Morta: non gratta più. La riportano in vita il Siero e la locanda.");
  } else {
    lines.push(`${info.label}: ${PAYS[n.state] || `i premi valgono ×${(info.mult || 0).toFixed(1)}`}`);
    lines.push(`Vita: ${meter.aliveTiers} su 5`);
    if (n.scratchCount) lines.push(`Grattate accumulate: ${n.scratchCount}. Cambiare dito non le azzera.`);
  }
  if (n.cremaHP > 0) lines.push(`🧴 Crema: ignora i prossimi ${n.cremaHP} danni`);
  if (n.smalto > 0) lines.push(`Smalto · ${n.smalto} ${n.smalto===1?"grattata protetta":"grattate protette"}. Anche i colpi consumano lo smalto.`);
  return lines.join("\n");
}

// Quanto paga: la cosa che conta quando scegli con quale dito grattare.
const PAYS = {
  kawaii: "i premi valgono doppio", sana: "premi pieni", graffiata: "premi pieni", sanguinante: "premi pieni",
  marcia: "prendi solo il 25% del premio",
};
const PAYS_SHORT = { kawaii: "premio ×2", sana: "premio pieno", graffiata: "premio pieno", sanguinante: "premio pieno", marcia: "premio 25%", morta: "non gratta" };

const fingerNames=["Pollice","Indice","Medio","Anulare","Mignolo"];
function WearGuide({n,fast,tool,mania,tools,onEquip,toolLocked}) {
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
  const [offset,setOffset]=useState(0);
  useEffect(()=>{
    if(tool?.inventoryIdx!=null)setOffset(tool.inventoryIdx);
  },[tool?.inventoryIdx]);
  const picked=tool?.inventoryIdx??(offset%Math.max(1,tools.length));
  const item=tools[picked]||tool;
  // Uno scatto per gesto. Lo scorrimento esplora a mano libera e cambia
  // direttamente l'attrezzo se ne abbiamo già uno in mano.
  const drag=useRef(null),swiped=useRef(false),wheelTime=useRef(-Infinity);
  if(!card){
    if(!item||!onEquip)return null;
    const browse=!toolLocked&&tools.length>1;
    const step=dir=>{
      if(!browse)return;
      const next=(picked+dir+tools.length)%tools.length;
      setOffset(next);
      if(tool)onEquip(next);
    };
    const start=e=>{
      swiped.current=false;
      if(!browse||!e.isPrimary||e.button!==0)return;
      drag.current={id:e.pointerId,x:e.clientX};
      e.currentTarget.setPointerCapture(e.pointerId);
    };
    const move=e=>{
      if(drag.current?.id!==e.pointerId)return;
      const dx=e.clientX-drag.current.x;
      if(Math.abs(dx)>7)swiped.current=true;
      e.currentTarget.style.setProperty("--pull",Math.min(49,Math.max(-49,dx*.6))+"px");
    };
    const finish=e=>{
      if(drag.current?.id!==e.pointerId)return;
      const dx=e.clientX-drag.current.x;
      drag.current=null;
      e.currentTarget.style.removeProperty("--pull");
      if(e.type==="pointerup"&&Math.abs(dx)>Math.max(20,e.currentTarget.getBoundingClientRect().width*.16)){
        swiped.current=true;
        step(dx>0?-1:1);
      }
    };
    const scroll=e=>{
      if(!browse||Math.abs(e.deltaX)<5||Math.abs(e.deltaX)<Math.abs(e.deltaY))return;
      const last=wheelTime.current;
      wheelTime.current=e.timeStamp;
      if(e.timeStamp-last>155)step(Math.sign(e.deltaX));
    };
    return <div className="thumb-tool security k-tilt" data-tilt="" style={{"--deg":3,"--rosette":rosette}}>
      <small>{tool?"IN MANO":"GRATTATORE"}{browse&&<span>{picked+1}/{tools.length}</span>}</small>
      <button className="take-tool" disabled={toolLocked} onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} onWheel={scroll}
        onKeyDown={e=>{if(browse&&["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}}
        onClick={e=>{if(!e.detail||!swiped.current)onEquip(picked)}}
        aria-label={(tool?"Posa ":"Impugna ")+item.name} aria-description={item.desc}>
        <span className="seal" key={picked+"-"+item.id}>
          <span className="relief"><Asset id={"item-"+item.id} emoji={item.emoji} size="100%" pixel={false}/></span>
        </span>
        <strong aria-live="polite">{item.id==="portaChiavi"?"SCRATCH-LITE":item.name}</strong>
        <span className="tool-effect">{item.effect==="portaChiavi" ? "Sconfitte di fila "+(item.consecutiveLosses||0)+"/3" : benefits[item.id]||"Protegge l’unghia"}</span>
        <b>{toolLocked?"Bloccato":tool?"Posa":"Impugna"} <em>{item.usesLeft>90?"∞":item.usesLeft===1?"1 uso":item.usesLeft+" usi"}</em></b>
      </button>
      {browse&&<>
        <button aria-label="Grattatore precedente" onClick={()=>step(-1)}><i aria-hidden="true"/></button>
        <button aria-label="Grattatore successivo" onClick={()=>step(1)}><i aria-hidden="true"/></button>
      </>}
    </div>;
  }
  const f=forecast(n,card,tool,mania,fast);
  return <div className="wear-guide" aria-live="polite">
    <small>{card.name}</small>
    {f.note?<span>{f.note}</span>:<>
      <strong>{f.left===1?"Alla prossima casella":"Tra "+f.left+" caselle"}<br/>{f.transition}</strong>
      <div className="wear-track">{Array.from({length:f.limit},(_,j)=><i key={j} className={j<f.left?"full":""}/>)}</div>
    </>}
  </div>;
}

function Hand({nails,groups,active,locked,select,combat,fast,tool,mania,tools,onEquip,toolLocked}) {
  const [inspected,inspect]=useState(null);
  const remembered=useRef({});
  const group=groups.find(g=>g.items.includes(active))||groups[0];
  const switchTo=g=>{
    if(locked||group===g)return;
    const dest=usableDigit(g,nails,remembered.current[g.key]);
    if(dest===undefined)return;
    remembered.current[group.key]=active;
    inspect(null);
    select(dest);
  };
  const foot=group.key==="piede";
  const i=group.items.includes(inspected)?inspected:group.items.includes(active)?active:group.items[0],n=nails[i];
  const info=NAIL_INFO[n.state], visual=getNailVisual(n);
  const mod=wornImplant(n);
  const implant=mod&&CHIRURGO_IMPLANT_IDS.has(n.implant)?CHIRURGO_SLOTS[n.implant]:null;
  const name=idx=>foot?"Alluce":fingerNames[group.items.indexOf(idx)];
  return <section className="hand97" aria-label={GROUP_LABEL[group.key]}>
    {groups.length>1&&<div className="hand-switch">
      {groups.map(g=><button type="button" key={g.key} aria-label={GROUP_LABEL[g.key]} aria-pressed={g===group} data-active={g===group} disabled={locked||usableDigit(g,nails)===undefined}
        onClick={()=>switchTo(g)}>{{dx:"Destra",sx:"Sinistra",piede:"Piede"}[g.key]}</button>)}
    </div>}
    <div className={foot?"foot-print":"hand-print"} data-side={group.key}>
      {!foot&&<DealerHand group={group} nails={nails} active={active} over={inspected}/>}
      {group.items.map((index,j)=>{
        const [x,y,a,w,h]=joints[j]||joints[0];
        const digit=nails[index],chosen=index===active;
        return <button type="button" className={foot?"toe97":"digit97"} key={index} aria-label={name(index)+" "+(index+1)+" · "+nailLabel(digit)}
          aria-pressed={chosen} aria-disabled={locked||digit.state==="morta"}
          style={foot?undefined:{left:x+"%",top:(y-6)/142*100+"%",width:w+"%",height:h/142*100+"%",rotate:a+"deg","--counter":-a+"deg"}}
          data-audio="nail" data-audio-variant={j} onPointerEnter={()=>inspect(index)} onPointerLeave={()=>inspect(null)}
          onFocus={()=>inspect(index)} onBlur={()=>inspect(null)}
          onClick={()=>{if(!locked&&!chosen&&digit.state!=="morta"){select(index)}}}>
          {foot&&<span><NailIcon nail={digit} size={91}/></span>}
          {!foot&&<b>{index+1}</b>}
        </button>
      })}
    </div>
    <Tooltip text={tipFor(n,info,implant,readNail(n))}>
      <div className="digit-info">
        <small>{name(i)} · {i===active?"IN USO":"DITO "+(i+1)}</small>
        <strong style={{color:mod?visual.color:n.state==="morta"?"#ad9aaa":n.state==="unghiaNera"?"#c5c6e4":n.state==="piede"?"#badcff":info.color}}>{mod?mod.name.replace(/^Unghia (di |da |d[’'])?/,""):nailLabel(n)}</strong>
        <span>{mod?"premio ×"+String(mod.prizeMult).replace(".",","):PAYS_SHORT[n.state]||"premio ×"+info.mult}</span>
        {foot&&!implant&&n.state!=="morta"&&<span className="toe-resistance">Resistenza ×3</span>}
        {implant?<NailSlotBar nail={n} chirurgo={implant}/>:<NailTierBar nail={n}/>}
        {mod && <span>{n.implantUses} {n.implantUses===1?"uso":"usi"}</span>}

      </div>
    </Tooltip>
    {!combat && <WearGuide tools={tools} onEquip={onEquip} toolLocked={toolLocked} n={n} fast={fast} tool={tool} mania={mania}/>}
  </section>;
}

function NailRailImpl({ tools=[], onEquip, toolLocked, mania, fast, nails, activeNail, onSelectNail, locked = false, equippedGrattatore = null, wearMode }) {
  const alive = nails.filter(n => n.state !== "morta").length;

  // Raggruppa mantenendo l'indice originale (serve a onSelectNail).
  const groups = sideGroups(nails);
  return (
    <nav aria-label="Unghie" className="sh-rail">
      <header><span className="k-label">Le tue unghie</span><span style={{ fontSize: 18 }}>{alive}/{nails.length}</span></header>
      {wearMode && <WearMeter mode={wearMode} nails={nails} activeNail={activeNail}
        tool={wearMode==="combat" && ["widePerfect","bossShield"].includes(equippedGrattatore?.effect) ? equippedGrattatore : null} />}
      <Hand groups={groups} tools={tools} onEquip={onEquip} toolLocked={toolLocked} tool={equippedGrattatore} mania={mania}
        combat={!!wearMode} fast={fast} nails={nails} active={activeNail} locked={locked} select={onSelectNail}/>
      {/* Grattatore equipaggiato: sostituisce l'unghia nel gesto */}
      {wearMode && equippedGrattatore && (
        <Tooltip text={`${equippedGrattatore.name}\n${equippedGrattatore.desc}`} color="#8ab9e7">
          <div style={{ margin: "0 12px 10px", padding: 9, background: "#070e25", boxShadow: "inset 0 0 0 2px #8ab9e7", display: "grid", gridTemplateColumns: "34px minmax(0,1fr)", gap: 10, alignItems: "center" }}>
            <Asset id={`item-${equippedGrattatore.id}`} emoji={equippedGrattatore.emoji} size={34} />
            <span style={{ fontSize: 16, lineHeight: 1.1 }}>
              <span style={{ display: "block", color: "#8ab9e7" }}>In mano</span>{equippedGrattatore.name}
            </span>
          </div>
        </Tooltip>
      )}
      {locked&&<div className="sh-hint">Bloccate finché non finisci</div>}
    </nav>
  );
}

export const NailRail = memo(NailRailImpl);
