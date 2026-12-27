import {CastPortrait} from "../cast/CastPortrait.jsx";
import { smokePreview } from "../../utils/fortune.js";
import {useRef,useState} from "react";
import {LooseTray} from "../inventory/LooseTray.jsx";
import {ArchiveWindow} from "../desk/ArchiveWindow.jsx";
import {AudioEngine} from "../../audio.js";
import { PrintMark } from "../PrintMark.jsx";
import { ACHIEVEMENTS } from "../../data/achievements.js";
import { CARD_TYPES } from "../../data/cards.js";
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
      <section className="md-card md-night security" data-wide={horizontal}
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

export function FoundModal({ found, onClose }) {
  const { name = "", emoji, desc = "", subtitle, rarity, tokenId, assetId, choices, buttonLabel, tone } = found;
  const ticket = CARD_TYPES.find(c => c.name === name);
  const [rarityWord, rarityTone] = RARITY[rarity] || [];
  const buttons = choices
    ? choices.map((ch, i) => <KBtn key={i} kind={i ? "plain" : ""} onClick={() => { ch.action?.(); onClose(); }}>{ch.label}</KBtn>)
    : <KBtn onClick={onClose} autoFocus>{buttonLabel || "Ok"}</KBtn>;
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

const trophyArt = {
  first_win:"🏆", rico:"💰", paperone:"item-oro", untouchable:"combat-difesa",
  surgeon:"item-coltelloAffilato", gambler:"🍒", dreamer:"🌙", combo_master:"⚡",
  scratcher:"nail-sana", broke:"🍀", triple7:"7️⃣",
  all_nails_dead:"💀", tumore:"hud-tumore", vecchio_luce:"⭑", vecchio_ombra:"🌑",
};

function TrophyStamp({entry}) {
  if(entry.id==="piede")return <NailIcon nail={{state:"piede"}} size="1em"/>;
  const mark=trophyArt[entry.id] || "🏆";
  return mark.includes("-") ? <Asset id={mark} size="1em"/> : <PrintMark symbol={mark}/>;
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

function Medal({entry}) {
  return <span aria-hidden="true" className="arch-medal" data-rare={!!entry.secret}>
    <span><TrophyStamp entry={entry}/></span>
  </span>;
}

export function TrophiesModal({ unlocked={}, onClose }) {
  const earned=ACHIEVEMENTS.filter(a=>unlocked[a.id]).map(a=>({...a,key:a.id}));
  const missing=ACHIEVEMENTS.filter(a=>!unlocked[a.id]);
  const [list,show]=useState(false);
  return <ArchiveWindow label="Medagliere" title="I trofei" onClose={onClose}
    headRight={<Progress n={earned.length} tot={ACHIEVEMENTS.length} onClose={onClose}/>}>
    <div className="archive-tabs">
      <KBtn size="small" kind={list?"dark":""} aria-pressed={!list} data-audio="card" onClick={()=>show(false)}>Medaglie</KBtn>
      <KBtn size="small" kind={list?"":"dark"} aria-pressed={list} data-audio="card" onClick={()=>show(true)}>Da conquistare · {missing.length}</KBtn>
    </div>
    {list?<section className="archive-list">
      {missing.map(a=><article key={a.id} className="k-sheet">
        <b>{a.secret?"?":<TrophyStamp entry={a}/>}</b>
        <div><h3>{a.secret?"Segreto":a.name}</h3>{a.secret?"Da scoprire":a.desc}</div>
      </article>)}
      {!missing.length&&<p>Hai conquistato tutte le medaglie.</p>}
    </section>:<LooseTray archive kind="medals" entries={earned} stamp="AL MERITO" empty="Qui andrà la tua prima medaglia."
      emptyNote="Apri «Da conquistare» per vedere gli obiettivi. I trofei segreti si svelano quando li ottieni."
      art={a=><Medal entry={a}/>}>
      {a=><div className="loose-note k-sheet">
        <small>{a.secret?"TROFEO SEGRETO":"TROFEO"} · N° {String(1+ACHIEVEMENTS.findIndex(x=>x.id===a.id)).padStart(2,"0")}</small>
        <div className="inspect97"><Medal entry={a}/></div>
        <h3>{a.name}</h3><hr className="k-dash"/><p>{a.desc}</p>
        <small>{new Date(unlocked[a.id].unlockedAt).toLocaleDateString("it-IT")}</small>
      </div>}
    </LooseTray>}
  </ArchiveWindow>;
}

export function RelicsModal({ discovered=[], enabled=[], onToggle, onClose }) {
  const all=Object.entries(RELIC_DEFS);
  const known=all.filter(([id])=>discovered.includes(id)).map(([id,def])=>({...def,id,key:id,active:enabled.includes(id)}));
  return <ArchiveWindow label="Reliquiario" title="Le reliquie" z={99000} onClose={onClose}
    headRight={<Progress n={known.length} tot={all.length} onClose={onClose}/>}>
    <LooseTray archive kind="velvet" entries={known} stamp="EX VOTO" empty="Non hai ancora trovato reliquie."
      emptyNote="I mini boss e i boss possono lasciarne una. Torna qui per scegliere quali portare nella prossima partita."
      help={"Prossima partita · "+known.filter(a=>a.active).length+" in tasca. Scegline una per cambiare."}>
      {a=><div className="loose-note k-sheet">
        <small>{a.active?"IN TASCA":"NEL RELIQUIARIO"} · {a.rarity.toUpperCase()}</small>
        <div className="inspect97"><Asset key={a.id} id={"item-"+a.id} emoji={a.emoji} size={114}/></div>
        <h3>{a.name}</h3><hr className="k-dash"/><p>{a.desc}</p>
        <KBtn size="small" kind={a.active?"red":""} aria-pressed={a.active} onClick={()=>onToggle(a.id)}>
          {a.active?"Lascia qui":"Porta in partita"}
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
