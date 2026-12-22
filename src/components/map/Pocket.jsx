import { GRATTATORE_DEFS, ITEM_DEFS } from "../../data/items.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import "../modals/modals.css";

// Tasca sotto la mappa: grattatori (un clic li impugna) e oggetti (un clic li usa).
export function Pocket({ player, onEquip, onUse }) {
  if (!player.items.length && !player.grattatori.length) return null;
  return (
    <div className="pk" aria-label="In tasca">
      {player.grattatori.map((g, i) => (
        <Tooltip key={`g${i}`} text={GRATTATORE_DEFS[g.id]?.desc || g.name}>
          <button type="button" data-tool={g.id} data-tilt="" className="k-tilt" onClick={() => onEquip(i)} aria-pressed={player.equippedGrattatore?.inventoryIdx === i}>
            <Asset id={`item-${g.id}`} emoji={g.emoji} size={28} />{g.name}<small>×{g.usesLeft}</small>
          </button>
        </Tooltip>
      ))}
      {player.items.map((id, i) => ITEM_DEFS[id] && (
        <Tooltip key={i} text={ITEM_DEFS[id].desc}>
          <button type="button" onClick={() => onUse(i)}><Asset id={`item-${id}`} emoji={ITEM_DEFS[id].emoji} size={28} />{ITEM_DEFS[id].name}</button>
        </Tooltip>
      ))}
    </div>
  );
}
