import { PrintMark } from "../PrintMark.jsx";
import { ACHIEVEMENTS } from "../../data/achievements.js";
import { CARD_TYPES } from "../../data/cards.js";
import { RELIC_DEFS } from "../../data/items.js";
import { NAIL_INFO } from "../../data/nails.js";
import { MAX_ITEMS } from "../../data/theme.js";
import { assetIdByName } from "../../assets/nameIndex.js";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";
import { TicketThumb } from "../TicketThumb.jsx";
import { TokenCard } from "../tokens/TokenCard.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import "./modals.css";

// ─── FINESTRE DEL GIOCO ─────────────────────────────────────────
// Una sola forma per ogni "è successo qualcosa": figura sul raggio, titolo,
// una frase, i bottoni. Lo stato resta in scratchlite.

const RARITY = {
  comune: ["Comune", "#e6d6a8"], media: ["Non comune", "#9fd8c4"], rara: ["Raro", "#8fc4ff"], epica: ["Epico", "#ffb08a"],
  rarissimo: ["Rarissimo", "#ffcf38"], rarissima: ["Rarissimo", "#ffcf38"], leggendaria: ["Leggendario", "#ffcf38"],
};

function Notice({ label, title, tone = "#1f7a52", figure, children, buttons, width = 480, z = 99998, shine = false }) {
  return (
    <div className="k-veil" role="dialog" aria-modal="true" aria-label={title} style={{ zIndex: z }}>
      <section className="k-paper md-card k-pop" style={{ "--w": `${width}px`, "--tone": tone }}>
        {figure && <div className={`md-pic k-tilt k-foil${shine ? " k-shine" : ""}`} data-tilt=""><span>{figure}</span></div>}
        {label && <span className="k-stamp md-label">{label}</span>}
        <h2>{title}</h2>
        {children}
        <div className="md-buttons">{buttons}</div>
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
  if (tokenId) return (
    <Notice label={subtitle} title="Una pedina nuova" tone="#5a4aa8" width={560} buttons={buttons}>
      <div style={{ width: "100%" }}><TokenCard id={tokenId} /></div>
    </Notice>
  );
  return (
    <Notice label={subtitle || "Hai trovato"} title={name} tone={tone || (/💀|🩸|🚫|🤡|👋|💥/u.test(emoji || "") ? "#a8281a" : "#1f7a52")} shine={!!rarityTone && rarity !== "comune"} buttons={buttons}
      figure={ticket ? <TicketThumb card={ticket} width={150} /> : <Asset id={assetId || assetIdByName(name)} emoji={emoji || "✦"} size={100} />}>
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
          const info = NAIL_INFO[n.state], ok = canPick(n);
          return (
            <button key={i} type="button" disabled={!ok} data-tilt={ok ? "" : undefined} className="k-tilt md-nail" onClick={() => onPick(i, n)}
              aria-label={`${info.label}${i === activeNail ? ", in uso" : ""}`}>
              <Asset id={`nail-${n.state}`} emoji="💅" size={66} pixel={false} />
              <span>{info.label}</span>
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
  const weed = type === "sigarettaErba";
  const full = !player || player.items.length >= MAX_ITEMS;
  return (
    <Notice label="Hai trovato" title={weed ? "Sigaretta con erba" : "Sigaretta"} tone={weed ? "#1f7a52" : "#58616b"} z={99999} width={540}
      figure={<Asset id={weed ? "item-sigarettaErba" : "item-sigaretta"} emoji={weed ? "🌿" : "🚬"} size={92} />}
      buttons={<><KBtn onClick={onSmoke}>Fumala ora</KBtn><KBtn kind="plain" onClick={onKeep} disabled={full}>{full ? "Zaino pieno" : "Nello zaino"}</KBtn></>}>
      <div className="md-text">
        <p>{weed ? "+2 Fortuna per 4 tappe e cura l'unghia in uso." : "+1 Fortuna per 4 tappe."}</p>
        <p>{weed ? "Dopo 4 biglietti l'unghia diventa Pollice Verde: premi più alti." : "Dopo 3 biglietti l'unghia in uso diventa Nera: premi più bassi."}</p>
        {(player?.smokesTotal || 0) >= 4 && !player.tumore && <p className="is-bad">Questa è la quinta: perdi 5 Fortuna per tutta la partita.</p>}
      </div>
    </Notice>
  );
}

export function DreamModal({ dream, onWake }) {
  return (
    <Notice label="Stai sognando" title="Un sogno strano" tone="#5a4aa8" z={99999} width={540} figure={<span style={{ fontSize: 84 }} className="k-sway">{dream.emoji}</span>} buttons={<KBtn onClick={onWake}>Svegliati</KBtn>}>
      <div className="md-text"><Lines text={dream.text} />{dream.effect && <p className="md-effect">{dream.effect}</p>}</div>
    </Notice>
  );
}

export function StampOverlay({ stamp }) {
  return <div className="md-stamp"><span>{stamp.text || stamp}</span></div>;
}
export function SmokeCloud({ tumor }) {
  return <div className="md-smoke"><span>💨</span><b>{tumor ? "−5 Fortuna, per sempre" : "+ Fortuna"}</b></div>;
}

const trophyArt = {
  first_win:"🏆", rico:"💰", paperone:"item-oro", untouchable:"combat-difesa",
  surgeon:"item-coltelloAffilato", gambler:"🍒", dreamer:"🌙", combo_master:"⚡",
  scratcher:"nail-sana", broke:"🍀", piede:"nail-piede", triple7:"7️⃣",
  all_nails_dead:"💀", tumore:"hud-tumore", vecchio_luce:"⭑", vecchio_ombra:"🌑",
};

function TrophyStamp({entry}) {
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

export function TrophiesModal({ unlocked, onClose }) {
  return (
    <KWindow label="Album" title="I trofei" width={1160} onClose={onClose} headRight={<Progress n={Object.keys(unlocked).length} tot={ACHIEVEMENTS.length} onClose={onClose} />}>
      <div className="k-album k-trophies">
        {ACHIEVEMENTS.map((a, i) => {
          const got = unlocked[a.id], hidden = a.secret && !got;
          return (
            <article key={a.id} data-tilt={got ? "" : undefined} className={`k-sheet k-figurine k-tilt k-foil k-deal${got ? "" : " is-off"}`} style={{ "--i": i, "--ray": "#8a5a12" }}>
              <div className={`k-pic${got ? " k-shine" : ""}`} style={{ position: "relative", "--i": i }}>{hidden ? "?" : <TrophyStamp entry={a}/>}</div>
              <span className="k-serial">N° {String(i+1).padStart(2,"0")}</span>
              <strong>{hidden ? "Segreto" : a.name}</strong>
              <p>{hidden ? "Da scoprire" : a.desc}</p>
              {got && <span className="k-note">{new Date(got.unlockedAt).toLocaleDateString("it-IT")}</span>}
            </article>
          );
        })}
      </div>
    </KWindow>
  );
}

export function RelicsModal({ discovered, enabled, onToggle, onClose }) {
  const all = Object.entries(RELIC_DEFS);
  return (
    <KWindow label="Album" title="Le reliquie" width={1160} z={99000} onClose={onClose} headRight={<Progress n={discovered.length} tot={all.length} onClose={onClose} />}>
      <p style={{ margin: "0 0 20px", fontSize: 19 }}>Quelle che hai trovato puoi portarle nella prossima partita. Ora ne porti {enabled.length}.</p>
      <div className="k-album k-relics" style={{ "--min": "200px" }}>
        {all.map(([id, def], i) => {
          const known = discovered.includes(id), on = enabled.includes(id);
          return (
            <article key={id} data-tilt={known ? "" : undefined} className={`k-sheet k-figurine k-tilt k-foil k-deal${known ? "" : " is-off"}`} style={{ "--i": i, "--ray": "#5a4aa8" }}>
              <div className={`k-pic${known ? " k-shine" : ""}`} style={{ position: "relative" }}>{known ? <Asset id={`item-${id}`} emoji={def.emoji} size={70} /> : "?"}</div>
              <strong>{known ? def.name : "Da scoprire"}</strong>
              <p style={{ flex: 1 }}>{known ? def.desc : "La lasciano i mini boss e i boss."}</p>
              {known && <KBtn size="small" kind={on ? "red" : "plain"} aria-pressed={on} onClick={() => onToggle(id)}>{on ? "La porti" : "Porta"}</KBtn>}
            </article>
          );
        })}
      </div>
    </KWindow>
  );
}

export function StatsModal({ stats, onClose }) {
  const runs = stats.totalRuns || 0, wins = stats.totalWins || 0;
  return (
    <KWindow label="Archivio" title="Le tue partite" width={640} onClose={onClose} footer={<KBtn onClick={onClose}>Chiudi</KBtn>}>
      <div className="k-paper" style={{ marginBottom: 12, padding: "18px 40px 22px" }}>
        <div className="k-ledger">
          {[["Partite giocate", runs], ["Partite vinte", wins], ["Quante ne vinci", runs ? `${Math.round((wins / runs) * 100)}%` : "0%"],
            ["Soldi guadagnati", `€${fmtMoney(stats.totalMoneyEarned || 0)}`], ["Biglietti grattati", stats.totalCardsScratched || 0]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
        </div>
      </div>
    </KWindow>
  );
}
