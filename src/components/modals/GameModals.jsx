import {PinBackpack} from "./PinBackpack.jsx";
import {CastPortrait} from "../cast/CastPortrait.jsx";
import { smokePreview } from "../../utils/fortune.js";
import {useRef,useState} from "react";
import {LooseTray} from "../inventory/LooseTray.jsx";
import {ArchiveWindow} from "../desk/ArchiveWindow.jsx";
import {AudioEngine} from "../../audio.js";
import { PrintMark } from "../PrintMark.jsx";
import "./trophies.css";
import { currentCounts, goals, trophyProgress } from "../../utils/trophyProgress.js";
import { ACHIEVEMENTS, TROPHY_HINTS } from "../../data/achievements.js";
import { CARD_TYPES } from "../../data/cards.js";
import { RELIC_START_SLOTS } from "../../utils/hasRelic.js";
import "./relics.css";
import { RELIC_DEFS } from "../../data/items.js";
import {NailIcon,nailLabel} from "../shell/NailArt.jsx";
import { MAX_ITEMS } from "../../data/theme.js";
import { assetIdByName } from "../../assets/nameIndex.js";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";
import { TicketThumb } from "../TicketThumb.jsx";
import { TokenCard } from "../tokens/TokenCard.jsx";
import { KBtn } from "../kit/Kit.jsx";
import {rosette} from "../event/securityPrint.js";
import "../kit/foil.css";
import "./modals.css";

// ─── FINESTRE DEL GIOCO ─────────────────────────────────────────
// Una sola forma per ogni "è successo qualcosa": figura sul raggio, titolo,
// una frase, i bottoni. Lo stato resta in scratchlite.

const RARITY = {
  comune: ["Comune", "#e6d6a8"], media: ["Non comune", "#b8cfe5"], rara: ["Raro", "#8fc4ff"], epica: ["Epico", "#ffb08a"],
  rarissimo: ["Rarissimo", "#ffcf38"], rarissima: ["Rarissimo", "#ffcf38"], leggendaria: ["Leggendario", "#ffcf38"],
};

function Notice({label,title,tone,figure,children,buttons,width=480,z=99998,shine=false,stat}) {
  const horizontal=!!figure && width<650;
  const accent=tone==="#a8281a"?"#ff807f":shine?"#ffc4ff":"#9eceff";
  return (
    <div className="k-veil" role="dialog" aria-modal="true" aria-label={title} style={{zIndex:z}}>
      <section className="md-card md-night security" data-tilt="" data-wide={horizontal}
        style={{"--w":(horizontal?738:width)+"px","--tint":accent,"--rosette":rosette}}>
        {figure&&<div className="md-emblem seal k-tilt" data-tilt="">
          <span className="relief">{figure}</span>
          {stat&&<span className="md-stat">{stat}</span>}
        </div>}
        <article>
          {label&&<span className="md-label">{label}</span>}
          <h2>{title}</h2>
          {children}
          <div className="md-buttons">{buttons}</div>
        </article>
      </section>
    </div>
  );
}
const Lines = ({ text }) => text.split("\n").filter(l => l.trim()).map((l, i) => <p key={i}>{l}</p>);

function DeniedPass({gate,close}){
  const origin=useRef(null),done=useRef(false);
  const {bossName,quote,money,need,shortfall}=gate;
  const tear=e=>{
    if(done.current)return;
    done.current=true;
    AudioEngine.cardTap();
    const el=e.currentTarget;
    if(!el.animate||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return close();
    el.animate([{opacity:1},{translate:"0 32px",rotate:"4deg",opacity:0}],{duration:165,fill:"forwards"}).finished.then(close,close);
  };
  return <div className="k-veil denied" role="dialog" aria-modal="true" aria-label="Ingresso negato" style={{zIndex:99998}}>
    <section className="gate-pass" data-tilt="">
      <div className="gate-face">
        <header>Grattini　/　Pass d’ingresso <i/></header>
        <h2>{bossName}</h2><strong>Respinto</strong>
        <p>{quote}</p>
        <div className="gate-math">
          <span>Hai<b>€{money}</b></span>
          <span>Servono<b>€{need}</b></span>
          <span>Ti mancano<b>€{shortfall}</b></span>
        </div>
        <p>Riparti da inizio zona. Tieni soldi e biglietti.</p>
      </div>
      <button autoFocus onClick={tear}
        onPointerDown={e=>{if(e.isPrimary&&e.button===0){origin.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}}}
        onPointerMove={e=>{
          if(origin.current==null||!e.isPrimary)return;
          const pull=Math.min(48,Math.max(0,e.clientY-origin.current));
          e.currentTarget.style.setProperty("--pull",pull+"px");
        }}
        onLostPointerCapture={e=>{origin.current=null;e.currentTarget.style.removeProperty("--pull")}}>
        Torno più ricco <small>Stacca o clicca ↓</small>
      </button>
    </section>
  </div>
}

export function FoundModal({ found, onClose }) {
  const { name = "", emoji, desc = "", subtitle, rarity, tokenId, assetId, choices, buttonLabel, tone } = found;
  const ticket = CARD_TYPES.find(c => c.name === name);
  const [rarityWord, rarityTone] = RARITY[rarity] || [];
  const buttons = choices
    ? choices.map((ch, i) => <KBtn key={i} kind={i ? "plain" : ""} onClick={() => { ch.action?.(); onClose(); }}>{ch.label}</KBtn>)
    : <KBtn onClick={onClose} autoFocus>{buttonLabel || "Ok"}</KBtn>;
  if(found.gate)return <DeniedPass gate={found.gate} close={onClose}/>;
  if (found.portrait) return (
    <Notice label={subtitle} title={name} tone={tone} stat={found.stat} buttons={buttons}
      figure={<CastPortrait id={found.portrait} size={252} alt={name}/>}>
      <div className="md-text"><Lines text={desc}/></div>
    </Notice>
  );
  if (found.pouchReward) {
    const {from,to} = found.pouchReward;
    return <Notice label={subtitle} title={name} width={650} buttons={buttons}>
      <section className="md-pouch">
        <strong>Portapedine da {to} posti</strong>
        <div aria-hidden>{Array.from({length:to},(_,i)=><i key={i} data-new={i>=from}/>)}</div>
        <span>Da {from} a {to} posti · {to-from} pedine in più</span>
      </section>
      <div className="md-text"><Lines text={desc}/></div>
    </Notice>;
  }
  if (tokenId) return (
    <Notice label={subtitle} title="Una pedina nuova" tone="#5a4aa8" width={560} buttons={buttons}>
      <div style={{ width: "100%" }}><TokenCard id={tokenId} /></div>
    </Notice>
  );
  return (
    <Notice label={subtitle || "Hai trovato"} title={name} tone={tone || (/💀|🩸|🚫|🤡|👋|💥/u.test(emoji || "") ? "#a8281a" : "#1b3a7e")} shine={!!rarityTone && rarity !== "comune"} buttons={buttons}
      figure={found.toe ? <NailIcon nail={{state:"piede"}} size={108}/> : ticket ? <TicketThumb card={ticket} width={150} /> : (assetId || assetIdByName(name)) ? <Asset id={assetId || assetIdByName(name)} emoji={emoji} size={100} /> : null}>
      {rarityWord && <span className="k-chip" style={{ "--tone": rarityTone }}>{rarityWord}</span>}
      <div className="md-text"><Lines text={desc} /></div>
    </Notice>
  );
}

export function NailPickModal({ item, result, nails, activeNail, canPick, onPick, onStore, onCancel, onDone }) {
  if (result) return <Notice title="Fatto" figure={<span style={{ fontSize: 80 }}><PrintMark symbol={result.emoji}/></span>} buttons={<KBtn onClick={onDone}>Ok</KBtn>}><div className="md-text"><p>{result.text}</p></div></Notice>;
  return (
    <Notice label={item.fromZaino ? "Dallo zaino" : "Hai trovato"} title={item.name} width={nails.length > 5 ? 820 : 700}
      figure={<Asset id={assetIdByName(item.name)} emoji={item.emoji} size={92} />}
      buttons={<KBtn kind="plain" onClick={item.fromZaino ? onCancel : onStore}>{item.fromZaino ? "Annulla" : "Metti nello zaino"}</KBtn>}>
      <div className="md-text"><p>{item.desc}</p></div>
      <div className="md-ask">Su quale unghia?</div>
      <div className="md-nails">
        {nails.map((n, i) => {
          const label=nailLabel(n), ok = canPick(n);
          return (
            <button key={i} type="button" disabled={!ok} data-tilt={ok ? "" : undefined} className="k-tilt md-nail" onClick={() => onPick(i, n)}
              aria-label={`${label}${i === activeNail ? ", in uso" : ""}`}>
              <NailIcon nail={n} size={66}/>
              <span>{label}</span>
              {i === activeNail && <small>In uso</small>}
            </button>
          );
        })}
      </div>
    </Notice>
  );
}

export function NailLostModal({ onClose }) {
  return (
    <Notice label="Ahia" title="Hai perso un'unghia" tone="#a8281a" z={100000} figure={<Asset id="nail-morta" emoji="💀" size={100} pixel={false} />} buttons={<KBtn onClick={onClose}>Continua</KBtn>}>
      <div className="md-text"><p>Passi da solo alla prossima unghia viva. Per farla ricrescere ci vogliono il Siero o una buona stanza in locanda.</p></div>
    </Notice>
  );
}

export function SmokeModal({ type, player, onSmoke, onKeep }) {
  const { weed, count, fifth, ticks, bonus } = smokePreview(player || {}, type);
  const full = !player || player.items.length >= MAX_ITEMS;
  return (
    <Notice label="Hai trovato" title={weed ? "Canna" : "Sigaretta"} tone={weed ? "#1b3a7e" : "#58616b"} z={99999} width={540}
      figure={<Asset id={weed ? "item-sigarettaErba" : "item-sigaretta"} emoji={weed ? "🌿" : "🚬"} size={92} />}
      buttons={<><KBtn onClick={onSmoke}>Fumala ora</KBtn><KBtn kind="plain" onClick={onKeep} disabled={full}>{full ? "Zaino pieno" : "Nello zaino"}</KBtn></>}>
      <div className="md-text">
        {fifth ? <p className="is-bad">Quinta fumata. Perdi 5 Fortuna per tutta la partita e salti il bonus.</p>
          : <p>+{bonus} Fortuna per 4 tappe.{!player?.tumore && ` È la fumata ${count} su 5. Alla quinta perdi 5 Fortuna per tutta la partita.`}</p>}
        {weed && <p>Cura subito l’unghia in uso.</p>}
        <p>Fra {ticks} biglietti in tutto l’unghia in uso diventa {weed ? "Pollice Verde (premi ×2,5)" : "Nera (premi al 40%)"}.</p>
        {(weed ? player?.sigarettaTicks : player?.erbaTicks) === ticks && <p>Scadono insieme. Prevale Pollice Verde.</p>}
      </div>
    </Notice>
  );
}

export function DreamModal({ dream, onWake }) {
  return (
    <Notice label="Stai sognando" title="Un sogno strano" tone="#5a4aa8" z={99999} width={540} figure={<span style={{ fontSize: 84 }} className="k-sway"><PrintMark symbol={dream.emoji}/></span>} buttons={<KBtn onClick={onWake}>Svegliati</KBtn>}>
      <div className="md-text"><Lines text={dream.text} />{dream.effect && <p className="md-effect">{dream.effect}</p>}</div>
    </Notice>
  );
}

export function SmokeCloud({ tumor }) {
  return <div className="md-smoke"><span>💨</span><b>{tumor ? "−5 Fortuna, per sempre" : "+ Fortuna"}</b></div>;
}

function TrophyStamp({entry}) {
  return <Asset id={"trophy-"+entry.id} size="1em"/>;
}

export function TrophyToast({ trophy }) {
  return (
    <div className="k-paper md-trophy k-shine" role="status">
      <span style={{ fontSize: 44, lineHeight: 1 }}><TrophyStamp entry={trophy}/></span>
      <span><span className="k-label">Trofeo</span><b>{trophy.name}</b>{trophy.desc}</span>
    </div>
  );
}

function Progress({ n, tot, onClose }) {
  return (<>
    <div style={{ width: 190 }}><div className="k-meter"><span style={{ width: `${(n / tot) * 100}%` }} /></div></div>
    <span style={{ fontSize: 24 }}>{n}/{tot}</span>
    <KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn>
  </>);
}

export function TrophiesModal({ unlocked={}, onClose }) {
  const earned=ACHIEVEMENTS.filter(a=>unlocked[a.id]).map(a=>({...a,key:a.id}));
  const missing=ACHIEVEMENTS.filter(a=>!unlocked[a.id]);
  const open=missing.filter(a=>!a.secret);
  const hidden=missing.filter(a=>a.secret);
  const [tab,show]=useState(0);
  const counts=currentCounts(), rooms=trophyProgress().rooms||[];
  const entries=tab===1 ? open : hidden;
  return <ArchiveWindow label="Zaino" title="I trofei" onClose={onClose}
    headRight={<Progress n={earned.length} tot={ACHIEVEMENTS.length} onClose={onClose}/>}>
    <div className="archive-tabs">
      {["Spille · "+earned.length,"Sfide · "+open.length,"Segreti · "+hidden.length].map((label,i)=>
        <KBtn key={i} size="small" kind={tab===i?"":"dark"} aria-pressed={tab===i} data-audio="card" onClick={()=>show(i)}>{label}</KBtn>)}
    </div>
    {tab!==0?<section className="trophy-grid">
      {entries.map(a=><article key={a.id} data-secret={a.secret}>
        <b>{a.secret?"?":<TrophyStamp entry={a}/>}</b>
        <div><h3>{a.secret?"Segreto "+String(1+ACHIEVEMENTS.indexOf(a)).padStart(2,"0"):a.name}</h3>
          {a.secret ? TROPHY_HINTS[a.id] : a.desc}
          {goals[a.id] && <div className="trophy-track">
            <progress aria-label={a.name} value={counts[a.id]} max={goals[a.id]}/>
            <span>{a.id==="surgeon"?"Record ":""}{Math.floor(counts[a.id])}/{goals[a.id]}</span>
          </div>}
          {a.id==="dreamer"&&rooms.length>0&&<small>✓ {rooms.join(" · ")}</small>}
        </div>
      </article>)}
      {!entries.length&&<p>{tab===1?"Hai superato tutte le sfide.":"Hai svelato tutti i segreti."}</p>}
    </section>:<PinBackpack earned={earned} unlocked={unlocked} goals={()=>show(1)}/>}
  </ArchiveWindow>;
}

export function RelicsModal({ discovered=[], enabled=[], overflow=0, onToggle, onClose }) {
  const full = enabled.length >= RELIC_START_SLOTS;
  const all=Object.entries(RELIC_DEFS);
  const known=all.filter(([id])=>discovered.includes(id)).map(([id,def])=>({...def,id,key:id,active:enabled.includes(id)}));
  return <ArchiveWindow label="Reliquiario" title="Le reliquie" z={99000} onClose={onClose}
    headRight={<Progress n={known.length} tot={all.length} onClose={onClose}/>}>
    <div className="relic-rack" aria-live="polite">
      <div>
        <strong>Alla partenza · {enabled.length}/{RELIC_START_SLOTS}</strong>
        <span>{overflow ? "Tieni le prime due. Le altre restano nella raccolta." :
          "Quelle che trovi in partita si aggiungono alle tue."}</span>
      </div>
      {Array.from({length:RELIC_START_SLOTS},(_,i)=>{
        const id=enabled[i], r=RELIC_DEFS[id];
        return r ? <button type="button" key={id} onClick={()=>onToggle(id)} aria-label={"Togli "+r.name}>
          <Asset id={"item-"+id} size={40} emoji={r.emoji}/>{r.name}<b>×</b>
        </button> : <span className="relic-space" key={i}>Posto libero</span>;
      })}
    </div>
    <LooseTray archive kind="velvet" entries={known} stamp="EX VOTO" empty="Non hai ancora trovato reliquie."
      emptyNote="Sconfiggi un boss o cerca le teche segrete. Anche i mini boss possono lasciarti una reliquia."
      help={full?"Togli una reliquia con × per liberare un posto.":"Scegli una reliquia e portala nella prossima partita."}>
      {a=><div className="loose-note k-sheet">
        <small>{a.active?"IN TASCA":"NEL RELIQUIARIO"} · {a.rarity.toUpperCase()}</small>
        <div className="inspect97"><Asset key={a.id} id={"item-"+a.id} emoji={a.emoji} size={114}/></div>
        <h3>{a.name}</h3><hr className="k-dash"/><p>{a.desc}</p>
        <KBtn size="small" kind={a.active?"red":""} disabled={full&&!a.active} aria-pressed={a.active} onClick={()=>onToggle(a.id)}>
          {a.active?"Lascia qui":full?"Libera un posto con ×":"Porta in partita"}
        </KBtn>
      </div>}
    </LooseTray>
  </ArchiveWindow>;
}

export function StatsModal({ stats, onClose }) {
  const runs=stats.totalRuns||0, wins=stats.totalWins||0;
  const earned=stats.totalMoneyEarned||0, tickets=stats.totalCardsScratched||0;
  const [extended,setExtended]=useState(false);
  const [position,setPosition]=useState(null);
  const gesture=useRef(null);
  const height=116;
  const feed=value=>{
    setExtended(value);setPosition(null);
    if(value!==extended)AudioEngine.paperNote(value?4:1);
  };
  return <ArchiveWindow label="Registro di cassa" title="Le tue partite" width={640} onClose={onClose}
    headRight={<KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn>}>
    <section className="cash-register">
      <div className="printer97" aria-hidden="true"><span>RICEVITORIA</span><i/></div>
      <div className="tape97 k-paper">
        <div className="k-ledger">
          {[["Partite giocate",runs],["Partite vinte",wins],["Percentuale di vittorie",runs?Math.round(wins/runs*100)+"%":"0%"],
            ["Soldi guadagnati","€"+fmtMoney(earned)],["Biglietti grattati",tickets]].map(([k,v])=><div key={k}><span>{k}</span><b>{v}</b></div>)}
        </div>
        <div className="tape-extra" aria-hidden={!extended} style={{height:position??(extended?height:0),transition:position!=null?"none":undefined}}>
          <div className="k-ledger">
            <small>MEDIE PER PARTITA</small>
            <div><span>Incasso lordo</span><b>{runs?"€"+fmtMoney(earned/runs):"—"}</b></div>
            <div><span>Biglietti</span><b>{runs?(tickets/runs).toLocaleString("it-IT",{maximumFractionDigits:1}):"—"}</b></div>
          </div>
        </div>
        <button type="button" className="tape-handle" aria-expanded={extended} data-audio="card"
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return;
            gesture.current={pointer:e.pointerId,y:e.clientY,moved:false};
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e=>{
            const g=gesture.current;
            if(!g||g.pointer!==e.pointerId)return;
            const dy=e.clientY-g.y;
            if(Math.abs(dy)>4)g.moved=true;
            if(g.moved)setPosition(Math.min(height,Math.max(0,(extended?height:0)+dy)));
          }}
          onPointerUp={e=>{
            const g=gesture.current;
            if(!g||g.pointer!==e.pointerId)return;
            if(g.moved)feed(e.clientY-g.y>0);
            g.pointer=null;
          }}
          onPointerCancel={()=>{gesture.current=null;setPosition(null)}}
          onClick={e=>{if(!e.detail||!gesture.current?.moved)feed(!extended);gesture.current=null}}>
          {extended?"▲ Riavvolgi":"▼ Tira per le medie"}
        </button>
      </div>
    </section>
  </ArchiveWindow>;
}
