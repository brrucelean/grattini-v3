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
  maestroTe: "Maestro del Tè", guantaio: "Guantaio", pedinaro: "Il Pedinaro", start: "Inizio",
};
const FAMILY_TAG = {
  danger: ["Pericolo", "#c42f1f"], safe: ["Sicuro", "#1f7a52"], neutral: ["Affari", "#5a4aa8"],
  event: ["Evento", "#8e2f78"], secret: ["Segreto", "#3e4c5c"], boss: ["Boss", "#c42f1f"], start: ["Inizio", "#1f7a52"],
};

function Section({ title, right, children }) {
  return (
    <section className="k-plate" style={{ display: "flex", flexDirection: "column", gap: 13, minHeight: 0 }}>
      <div className="k-spread"><span className="k-label">{title}</span>{right && <span className="k-note">{right}</span>}</div>
      {children}
    </section>
  );
}
const Empty = ({ children }) => <span className="k-note" style={{ fontSize: 17 }}>{children}</span>;

export function NodeThreshold({ node, player, preScratchCount, onPreScratch, onEnter, bossGate, onEquipGrattatore, onUseItem, maxItems }) {
  const [tagLabel, tone] = FAMILY_TAG[nodeFamily(node)] || FAMILY_TAG.neutral;
  const isBoss = node.type === "boss";
  const name = node.secret ? "Tappa segreta" : isBoss ? (node.bossName || "Boss") : (NODE_NAMES[node.type] || node.type);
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
    <KScreen width={1010}>
      <article aria-label={`Prossima tappa: ${name}`} className="k-paper k-talk k-drop" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
        {isBoss && name==="Il Broker" ?
          <div aria-hidden style={{width:154,height:156,backgroundColor:"#18262a",overflow:"hidden",boxShadow:"3px 4px #76201b"}}>
            <img src={broker} alt="" style={{width:300,marginLeft:-73,marginTop:-12,imageRendering:"pixelated"}}/>
          </div> : <StagePortrait spriteId={spriteId} accent={tone} icon={icon} />}
        <div style={{ minWidth: 0 }}>
          <div className="k-row" style={{ marginBottom: 10 }}>
            <span className="k-stamp" style={{ "--tone": tone }}>{tagLabel}</span>
            {node.elite && node.type !== "tabaccaio" && <span className="k-stamp" style={{ "--tone": "#a8530c" }}>★ Élite: bottino doppio, nemico più duro</span>}
          </div>
          <h2>{name}</h2>
          <p className="k-line" style={{ marginTop: 10, fontSize: 21 }}>{desc}</p>
          {bossGate && (
            <p className="k-line" style={{ marginTop: 12, paddingTop: 12, borderTop: "2px dashed #98865f", fontSize: 19, color: bossGate.canEnter ? "#12634e" : "#b32917" }}>
              Per entrare devi avere almeno €{bossGate.minMoney}. Ne hai {fmtMoney(player.money)}.{" "}
              {bossGate.canEnter ? "Li mostri e basta: non li paghi." : "Se entri adesso torni all'inizio della mappa."}
            </p>
          )}
        </div>
        <KBtn size="big" kind={bossGate && !bossGate.canEnter ? "red" : ""} onClick={onEnter} style={{ alignSelf: "center" }}>Entra</KBtn>
      </article>

      <KRuling>Prima di entrare</KRuling>
      <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr 1fr", gap: 18, alignItems: "start" }}>
        <Section title="Biglietti in tasca" right={cards.length ? `ne gratti ancora ${left}` : null}>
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
        <Section title="Grattatori"><ToolTray player={player} onEquipGrattatore={onEquipGrattatore} bare /></Section>
        <Section title="Oggetti" right={`${items.length}/${maxItems}`}>
          {items.length === 0 ? <Empty>Non ne hai. Si trovano dal tabaccaio e negli zaini.</Empty> : (
            <div className="st-tools">
              {groupItems(items).map(({ id, count, indices }) => {
                const it = ITEM_DEFS[id];
                if (!it) return null;
                return (
                  <Tooltip key={id} text={`${it.name}\n${it.desc}\nClicca per usarlo.`}>
                    <button type="button" className="st-tool k-tilt k-foil" data-tilt="" onClick={() => onUseItem(indices[indices.length - 1])}>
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
