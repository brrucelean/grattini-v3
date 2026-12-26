import { useLayoutEffect, useRef, useState } from "react";
import { GRATTATORE_DEFS, ITEM_DEFS } from "../../data/items.js";
import { groupItems } from "../../utils/backpack.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import "../modals/modals.css";

// Gli oggetti uguali condividono un tasto. Ogni grattatore ha invece la propria usura.
export function Pocket({ player, onEquip, onUse }) {
  const tray = useRef(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const entries = player.grattatori.map((g, index) => ({
    ...g, index, tool:true, count:g.usesLeft, desc:GRATTATORE_DEFS[g.id]?.desc,
  }));
  for (const { id, count, indices } of groupItems(player.items)) {
    if (ITEM_DEFS[id]) entries.push({ ...ITEM_DEFS[id], id, index:indices[count-1], count });
  }
  const empty = !entries.length;
  useLayoutEffect(() => {
    if (empty) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(tray.current);
    return () => observer.disconnect();
  }, [empty]);
  if (empty) return null;

  // Misure del contenuto in pixel CSS prima della scala del tavolo.
  const compact = width < entries.length * 164;
  const perPage = width && width < entries.length * 66 ? Math.max(1, Math.floor((width-126)/66)) : entries.length;
  const pages = Math.ceil(entries.length/perPage);
  const current = Math.min(page, pages - 1);
  const start = current * perPage;
  return (
    <div ref={tray} className={compact ? "pk pk-compact" : "pk"} role="group" aria-label="In tasca">
      {entries.slice(start, start+perPage).map(({ id, index, tool, name, emoji, desc, count }) => {
        const label = tool ? name + (count===1 ? " · 1 uso" : ` · ${count} usi`) : name + (count>1 ? " ×"+count : "");
        return <Tooltip key={(tool ? "g"+index : "i")+id} text={desc ? label+"\n"+desc : label}>
          <button type="button" aria-label={label} data-tool={tool ? id : undefined} data-audio="item"
            aria-pressed={tool ? player.equippedGrattatore?.inventoryIdx === index : undefined}
            onClick={() => tool ? onEquip(index) : onUse(index)}>
            <Asset id={`item-${id}`} emoji={emoji} size={28} />
            {!compact && <span>{name}</span>}
            {(tool || count>1) && <small>{tool ? count : "×"+count}</small>}
          </button>
        </Tooltip>;
      })}
      {pages>1 && <div className="pk-pages">
        <button type="button" aria-label="Pagina precedente" onClick={()=>setPage((current+pages-1)%pages)}>◀</button>
        <span aria-live="polite">{current+1}/{pages}</span>
        <button type="button" aria-label="Pagina successiva" onClick={()=>setPage((current+1)%pages)}>▶</button>
      </div>}
    </div>
  );
}
