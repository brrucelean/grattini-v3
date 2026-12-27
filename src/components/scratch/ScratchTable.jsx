import {ticketPair} from "../../utils/ticketSynergies.js";
import {boltGuard} from "../../utils/collectRisk.js";
import {NailIcon,nailLabel} from "../shell/NailArt.jsx";
import {goldReadout,goldTier,goldHelp} from "../../utils/gold.js";
import { memo, useCallback } from "react";
import { GRATTATORE_DEFS } from "../../data/items.js";
import { SETTE_PRIZES, ticketGuide } from "../../data/cards.js";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { WearMeter } from "../WearMeter.jsx";
import { readNail } from "../NailMeter.jsx";
import { ReceiptPaper } from "../shell/LogColumn.jsx";
import { VolumeControl } from "../shell/VolumeControl.jsx";
import "../kit/kit.css";
import "./table.css";

// ─── TAVOLO DA GRATTATA ─────────────────────────────────────────
// Panno verde: a sinistra le regole del biglietto e l'unghia in uso, al
// centro il gioco, a destra avvisi, grattatori e scontrino.
// Nessuno stato nuovo: player e log arrivano da scratchlite.

function RuleRailImpl({ card, player, setHuntHost, intro=false }) {
  const guide = ticketGuide(card);
  const tempra=card.id==="boccaDrago"&&ticketPair(player,card,{intro})?.id==="tempra";
  const blocks=card.mechanic==="collect"?boltGuard([],player.equippedGrattatore,player.tokens).limit:0;
  return (
    <aside className="st-rail" aria-label="Come si vince">
      <section className="k-sheet st-rule k-drop">
        <h2>Come si vince</h2>
        {card.stamped&&<b className="st-sealed">TIMBRATO · Combinazione garantita</b>}
        <p>{blocks?"Il Bullone blocca "+(blocks===2?"i primi due STOP grazie alla Magnetica.":"il primo STOP.")+" Incassa prima del successivo.":guide.how}</p>
        {guide.risk && <p className="is-risk">{tempra?"A 2 fuochi perdi il bottino e danneggi l’unghia. Sfiora i denti. Evita quello che si scalda.":blocks?"Uno STOP senza protezione azzera il bottino. Abbandonare costa €10.":intro && card.malus?.type==="payExtra" ? "Offre Carmelo. Nessun addebito se perdi." : guide.risk}</p>}
        {card.id === "setteEMezzo" && (
          <div className="st-values">
            <b>A</b><span>vale 1</span>
            <b>2-7</b><span>il loro numero</span>
            <b>J Q K</b><span>valgono ½</span>
            <b>€1–5</b><span>premio coperto</span>
            {card.bancoTotal>=6&&card.bancoTotal<7&&<><b>Min. €{SETTE_PRIZES.close}</b><span>se fai {card.bancoTotal===6?"6½":"7"}</span></>}
            <b>€{SETTE_PRIZES.exact}</b><span>se fai 7½ esatto</span>
          </div>
        )}
      </section>
      {card.id==="portaFortuna" && <div ref={setHuntHost} style={{display:"contents"}}/>}
      <WearMeter nails={player.nails} activeNail={player.activeNail} card={card} tool={player.equippedGrattatore} mania={player.grattaMania} fast={player.fastNailDegradeMeta} />
    </aside>
  );
}
export const RuleRail = memo(RuleRailImpl);

function ToolTrayImpl({ player, onEquipGrattatore, bare = false, locked = false }) {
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
          <Tooltip key={idx} text={`${g.name}\n${g.desc || def?.desc || ""}\n${locked ? "Puoi cambiare attrezzo al prossimo biglietto" : inHand ? "Clicca per posarlo" : "Clicca per usarlo al posto dell'unghia"}`}>
            <button type="button" disabled={locked} className="st-tool k-tilt k-foil" data-tilt="" data-audio="item" data-tool={g.id} onClick={() => onEquipGrattatore?.(idx)}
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
      <span className="k-label">{locked && tools.length ? "Scelta fissata" : "Grattatori"}</span>
      {body}
    </section>
  );
}
export const ToolTray = memo(ToolTrayImpl);

export const Receipt = ReceiptPaper;

// setGameHost: ScratchCardView disegna qui (portal) gli avvisi del biglietto,
// così il biglietto non cambia mai misura.
export function RightRail({ player, onEquipGrattatore, log, setGameHost, children, locked = false }) {
  const hostRef = useCallback((el) => setGameHost?.(el), [setGameHost]);
  return (
    <aside className="st-rail" aria-label="Avvisi e attrezzi">
      <div ref={hostRef} style={{ display: "contents" }} />
      {children}
      <ToolTray locked={locked} player={player} onEquipGrattatore={onEquipGrattatore} />
      <div style={{ flex: "1 1 0", minHeight: 90, display: "flex", flexDirection: "column", overflow: "hidden" }}><Receipt log={log} /></div>
    </aside>
  );
}

// ── Barra in alto: biglietto, unghie, soldi ──
function ScratchGold({player}){
  const gold=goldReadout(player);
  const title=goldTier(gold.factor)+" · "+gold.count+"/3 timbri";
  return <Tooltip title={title} text={goldHelp(gold)} color="#ffcc72">
    <span className="st-gold" data-ready={gold.ready} tabIndex={0} aria-label={"Oro · "+title+(gold.ready?" · premio ×"+gold.factor:"")}>
      <span aria-hidden="true">{[1,2,3].map(i=><i key={i} data-full={i<=gold.count}>★</i>)}</span>
      Oro {gold.ready?"×"+gold.factor:gold.count+"/3"} <small>?</small>
    </span>
  </Tooltip>
}

export function TableTopBar({ goldPlayer, onPurse, title, nails, activeNail, money, children }) {
  return (
    <header className="st-bar">
      <h1>{title}</h1>
      {goldPlayer&&<ScratchGold player={goldPlayer}/>}
      <span style={{ flex: 1 }} />
      {children}
      <VolumeControl compact />
      <div role="list" aria-label="Unghie" style={{ display: "flex", gap: 7, alignItems: "center" }}>
        {nails.map((n, i) => <NailChip key={i} n={n} i={i} active={i === activeNail} />)}
      </div>
      <button type="button" onClick={onPurse} disabled={!onPurse} title="Apri il portamonete" aria-label={`Soldi: ${fmtMoney(money)} euro`} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 28, color: "#ffcf38", background:"none",border:0,fontFamily:"inherit" }}>
        <Asset id="hud-soldi" emoji="💰" size={26} />€{fmtMoney(money)}
      </button>
    </header>
  );
}

function NailChip({ n, i, active }) {
  const m = readNail(n);
  const col = m.off ? m.off.borderCol : m.col;
  return (
    <Tooltip text={`Dito ${i + 1}: ${nailLabel(n)}${active ? ", in uso" : ""}`} color={col}>
      <span role="listitem" aria-label={`Dito ${i + 1}, ${nailLabel(n)}${active ? ", in uso" : ""}`} style={{
        position: "relative", width: active ? 44 : 34, height: active ? 44 : 34, display: "grid", placeItems: "center",
        opacity: m.isDead ? 0.5 : 1, background: "#161d38",
        boxShadow: active ? `inset 0 0 0 3px ${col}, 0 0 0 2px #fff1ca` : `inset 0 0 0 2px ${col}`,
      }}>
        <NailIcon nail={n} size={active ? 34 : 26}/>
        {m.glyph && <span aria-hidden style={{ position: "absolute", right: 2, top: 1, fontSize: 14, color: col, lineHeight: 1 }}>{m.glyph}</span>}
      </span>
    </Tooltip>
  );
}
