import { ITEM_DEFS, GRATTATORE_DEFS } from "../../data/items.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { groupItems, groupGrattatori } from "../../utils/backpack.js";
import "../scratch/table.css";
import "./backpack.css";

// ─── ZAINO ───────────────────────────────────────────────────────
// Due tasche con i posti liberi in vista. Clic su un oggetto = lo usi, clic su
// un grattatore = lo prendi in mano o lo posi. Pezzi uguali in una casella
// sola con "×n": è solo visivo (utils/backpack.js), il clic agisce su uno.

function VipCard({ has }) {
  return (
    <Tooltip text={has ? "Tessera VIP\nDal tabaccaio trovi biglietti e oggetti rari." : "Qui va la Tessera VIP.\nTe la dà il Mendicante se gli lasci €5."}>
      {has
        ? <span className="bp-vip k-tilt k-foil k-shine" data-tilt="" role="img" aria-label="Tessera VIP">VIP<small>SOCIO ORO</small></span>
        : <span className="bp-vip is-empty" role="img" aria-label="Nessuna Tessera VIP">Niente VIP</span>}
    </Tooltip>
  );
}

function Piece({ id, emoji, name, tip, foot, count, active, i, onClick, label }) {
  return (
    <Tooltip text={tip}>
      <button type="button" className="st-tool bp-piece k-tilt k-foil k-deal" data-tilt="" data-audio="item" data-tool={GRATTATORE_DEFS[id] ? id : undefined} style={{ "--i": i }} aria-pressed={active} aria-label={label} onClick={onClick}>
        <Asset id={`item-${id}`} emoji={emoji} size={46} />
        <span className="nm">{name}</span>
        <span className="us">{foot}</span>
        {count > 1 && <span className="k-stamp" style={{ position: "absolute", right: -6, top: -8, zIndex: 5 }}>×{count}</span>}
      </button>
    </Tooltip>
  );
}

export function Backpack({ player, maxItems = 8, onUseItem, onToggleTool, onClose }) {
  const items = player.items || [];
  const tools = player.grattatori || [];
  const toolGroups = groupGrattatori(tools, player.equippedGrattatore?.inventoryIdx ?? null);
  const free = Math.max(0, maxItems - items.length);

  return (
    <KWindow title="Zaino" width={920} z={99995} onClose={onClose}
      headRight={<><VipCard has={!!player.hasVIP} /><KBtn kind="plain" size="small" onClick={onClose}>Chiudi</KBtn></>}>
      <div className="bp-pockets">
        <section>
          <div className="k-spread"><span className="k-label">Oggetti</span><span style={{ fontSize: 18 }}>{items.length}/{maxItems}</span></div>
          <p>Clicca un oggetto per usarlo.</p>
          <div className="bp-grid">
            {groupItems(items).map(({ id, count, indices }, i) => {
              const it = ITEM_DEFS[id];
              // si usa l'ultimo pezzo del gruppo: gli indici degli altri non si spostano
              return it && <Piece key={id} id={id} i={i} emoji={it.emoji} name={it.name} count={count} foot="usa" tip={`${it.name}\n${it.desc}`}
                label={`Usa ${it.name}`} onClick={() => onUseItem(indices[indices.length - 1], id)} />;
            })}
            {Array.from({ length: free }, (_, i) => <span key={`libero-${i}`} className="bp-free" aria-hidden />)}
          </div>
        </section>
        <section>
          <div className="k-spread"><span className="k-label">Grattatori</span><span style={{ fontSize: 18 }}>{tools.length || ""}</span></div>
          <p>{tools.length ? "Prendine uno in mano: gratta al posto dell'unghia." : "Non ne hai. Si comprano dal tabaccaio."}</p>
          <div className="bp-grid">
            {toolGroups.map(({ key, tool: g, count, indices, inHand }, i) => {
              const uses = g.usesLeft || 0;
              const usesText = uses > 90 ? "senza limite" : `${uses} ${uses === 1 ? "uso" : "usi"}`;
              return <Piece key={key} id={g.id} i={i} emoji={g.emoji} name={g.name} count={count} active={inHand} foot={inHand ? "in mano" : usesText}
                tip={`${g.name}\n${g.desc || GRATTATORE_DEFS[g.id]?.desc || ""}\nRestano: ${usesText}`}
                label={`${inHand ? "Posa" : "Prendi"} ${g.name}`} onClick={() => onToggleTool(indices[0], inHand)} />;
            })}
          </div>
        </section>
      </div>
    </KWindow>
  );
}
