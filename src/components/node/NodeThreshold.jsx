import {brokerOffer} from "../../utils/bossRules.js";
import {availableCash} from "../../utils/counter.js";
import {printThumbnail} from "../cast/print.js";
import "./threshold.css";
import { NODE_ICONS, NODE_TOOLTIPS } from "../../data/map.js";
import { BOSS_SPRITE } from "../../data/biomes.js";
import { ITEM_DEFS } from "../../data/items.js";
import { TicketThumb } from "../TicketThumb.jsx";
import { hasAsset } from "../../assets/registry.js";
import { fmtMoney } from "../../utils/money.js";
import { groupItems } from "../../utils/backpack.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { ToolTray } from "../scratch/ScratchTable.jsx";
import { nodeFamily } from "../map/mapTheme.js";
import { KBtn, KRuling, KScreen } from "../kit/Kit.jsx";
import broker from "../broker/broker.webp";
import { StagePortrait } from "../desk/StagePortrait.jsx";

// ─── LA SOGLIA — sosta prima di entrare in una tappa ─────────────
// Sopra chi trovi e il bottone per entrare; sotto quello che puoi fare prima:
// grattare un biglietto, prendere un grattatore, usare un oggetto.
const NODE_NAMES = {
  tabaccaio: "Tabaccaio", locanda: "Locanda", spacciatore: "Spacciatore", chirurgo: "Chirurgo",
  ladro: "Ladro", mendicante: "Mendicante", zaino: "Zaino abbandonato", miniboss: "Mini Boss",
  boss: "Boss", evento: "Vecchio misterioso", stregone: "Stregone", poliziotto: "Poliziotto", anziana: "Anziana",
  sacerdote: "Sacerdote", bambino: "Bambino", streamer: "Streamer", macellaio: "Macellaio",
  maestroTe: "Maestro del Tè", guantaio: "Guantaia", pedinaro: "Il Pedinaro", start: "Inizio",
};
const FAMILY_TAG = {
  danger: ["Pericolo", "#c42f1f"], safe: ["Sicuro", "#1f7a52"], neutral: ["Affari", "#5a4aa8"],
  event: ["Evento", "#8e2f78"], secret: ["Segreto", "#3e4c5c"], boss: ["Boss", "#c42f1f"], start: ["Inizio", "#1f7a52"],
};

function Section({ title, right, children }) {
  return (
    <section className="prep-bin">
      <div className="k-spread"><span className="k-label">{title}</span>{right && <span className="k-note">{right}</span>}</div>
      {children}
    </section>
  );
}
const Empty = ({ children }) => <span className="k-note" style={{ fontSize: 17 }}>{children}</span>;

export function nodeTitle(node){
  if (!node) return "Mappa";
  if (node._isVecchio) return "Carmelo";
  return node.secret ? "Tappa segreta" : node.bossName || NODE_NAMES[node.type] || node.type;
}

function PawnStub({player,minMoney,onRedeem}){
  const {relic,due}=player.pledge;
  const short=Math.max(0, minMoney+due-player.money, due-availableCash(player));
  return <aside className="pawn-pocket">
    <div><strong>In pegno · {relic.name}</strong>
      <span>{player.money>=minMoney?"Se inizi il duello, la perdi.":"Finché resti fuori, il pegno è salvo."}
      {short>0?" Ti mancano €"+fmtMoney(short)+" per riscattarla ed entrare.":" Dopo il riscatto ti restano €"+fmtMoney(player.money-due)+"."}</span></div>
    <button type="button" disabled={short>0} onClick={onRedeem}>Riscatta · €{due}</button>
  </aside>;
}

export function NodeThreshold({ node, player, preScratchCount, onPreScratch, onEnter, onRedeem, bossGate, onEquipGrattatore, onUseItem, maxItems }) {
  const [tagLabel, tone] = FAMILY_TAG[nodeFamily(node)] || FAMILY_TAG.neutral;
  const isBoss = node.type === "boss";
  const name = nodeTitle(node);
  const extraHp = bossGate && !bossGate.canEnter ? brokerOffer(name,player.money) : 0;
  const desc = (node.secret ? "Dietro questa porta c'è un regalo raro. Ne scegli uno solo." : (NODE_TOOLTIPS[node.type] || ""))
    .replace(/^\p{Extended_Pictographic}️?\s*/u, "");
  const bossKey = isBoss ? BOSS_SPRITE[node.bossName] : null;
  const spriteKey = bossKey && hasAsset(`spr-${bossKey}`) ? bossKey : node.type;
  const spriteId = !node.secret && hasAsset(`spr-${spriteKey}`) ? `spr-${spriteKey}` : null;
  const icon = node.secret ? "🔮" : NODE_ICONS[node.type] || "?";
  const left = Math.max(0, 3 - preScratchCount);
  const cards = player.scratchCards || [];
  const items = player.items || [];

  return (
    <KScreen className="prep97" width={1136}>
      <article aria-label={`Prossima tappa: ${name}`} className="prep-scene k-drop" data-boss={isBoss} style={{"--family":tone}}>
        <div className="prep-wing">{isBoss && name==="Il Broker" ?
          <div aria-hidden className="prep-broker">
            <img src={broker} onLoad={printThumbnail} alt="" />
          </div> : <StagePortrait spriteId={spriteId} accent={tone} icon={icon} size={180} />}</div>
        <div style={{ minWidth: 0 }}>
          <div className="k-row" style={{ marginBottom: 7 }}>
            <span className="k-stamp" style={{ "--tone": tone }}>{tagLabel}</span>
            {node.elite && node.type !== "tabaccaio" && <span className="k-stamp" style={{ "--tone": "#a8530c" }}>Élite · Bottino doppio</span>}
          </div>
          <h2>{name}</h2>
          {!extraHp && <p className="prep-line">{desc}</p>}
          {bossGate && (
            <p className="prep-gate" style={{color:bossGate.canEnter?"#99e0bc":"#ff9872"}}>
              Ingresso €{bossGate.minMoney} · Hai €{fmtMoney(player.money)}. {" "}
              {bossGate.canEnter ? "Devi solo mostrarli." : extraHp ? "Ogni euro che manca dà 1 vita al Broker. Puoi anche ripartire dal via." : "Se entri adesso torni all'inizio della mappa."}
            </p>
          )}
        </div>
        {extraHp ? <div data-broker-offer="" style={{display:"grid",gap:12}}>
          <KBtn onClick={()=>onEnter("scoperto")}>Sfida · +{extraHp} vita al Broker</KBtn>
          <KBtn kind="red" onClick={()=>onEnter()}>Rifai il giro</KBtn>
        </div> : <KBtn size="big" kind={bossGate && !bossGate.canEnter ? "red" : ""} onClick={onEnter} style={{ alignSelf: "center" }}>{bossGate && !bossGate.canEnter ? "Rifai il giro" : "Entra"}</KBtn>}
      </article>

      {isBoss && bossGate && player.pledge && <PawnStub player={player} minMoney={bossGate.minMoney} onRedeem={onRedeem}/>}
      <KRuling>Prima di entrare</KRuling>
      <div className="prep-stock">
        <Section title="Biglietti" right={cards.length ? `Ancora ${left} / 3` : null}>
          {cards.length === 0 ? <Empty>Non ne hai. Si comprano dal tabaccaio.</Empty> : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 12 }}>
                {cards.slice(0, 6).map((c, i) => (
                  <Tooltip key={i} text={c.name}>
                    <div className="k-deal" style={{ "--i": i, aspectRatio: "4/3" }}><TicketThumb card={c} width="100%" /></div>
                  </Tooltip>
                ))}
              </div>
              {cards.length > 6 && <span className="k-note">e altri {cards.length - 6}</span>}
              <KBtn disabled={left <= 0} onClick={onPreScratch} style={{ marginBottom: 6 }}>{left > 0 ? "Grattane uno" : "Ne hai già grattati 3"}</KBtn>
            </>
          )}
        </Section>
        <Section title="Grattatori" right={player.grattatori.length}><ToolTray player={player} onEquipGrattatore={onEquipGrattatore} bare /></Section>
        <Section title="Oggetti" right={`${items.length}/${maxItems}`}>
          {items.length === 0 ? <Empty>Non ne hai. Si trovano dal tabaccaio e negli zaini.</Empty> : (
            <div className="st-tools">
              {groupItems(items).map(({ id, count, indices }) => {
                const it = ITEM_DEFS[id];
                if (!it) return null;
                return (
                  <Tooltip key={id} text={`${it.name}\n${it.desc}\nClicca per usarlo.`}>
                    <button type="button" className="st-tool k-tilt k-foil" data-tilt="" data-audio="item" onClick={() => onUseItem(indices[indices.length - 1])}>
                      <Asset id={`item-${id}`} emoji={it.emoji} size={40} /><span className="nm">{it.name}</span>
                      <span className="us">{count > 1 ? `ne hai ${count}` : "usa"}</span>
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          )}
        </Section>
      </div>
    </KScreen>
  );
}
