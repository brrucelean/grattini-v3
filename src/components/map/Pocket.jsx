import {itemAction} from "../../hooks/useItemHandlers.js";
import { useLayoutEffect, useRef, useState } from "react";
import { ITEM_DEFS } from "../../data/items.js";
import { groupItems } from "../../utils/backpack.js";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import "../modals/modals.css";

// Scorciatoie per i consumabili. Gli attrezzi si scelgono sotto la mano.
export function Pocket({ player, onUse }) {
  const tray = useRef(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const entries = [];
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
      {entries.slice(start, start+perPage).map(({ id, index, name, emoji, desc, count }) => {
        const label = name + (count>1 ? " ×"+count : "");
        const info=itemAction(player,id);
        const help=[label,info.reason||info.note,desc].filter(Boolean).join("\n");
        return <Tooltip key={id} text={help}>
          <button type="button" aria-label={label} data-audio="item" aria-pressed={id==="cappelloSbirro"?!!info.active:undefined}
            data-blocked={!!info.reason} onClick={e=>{if(e.detail<=1)onUse(index)}}>
            <Asset id={`item-${id}`} emoji={emoji} size={28} />
            {!compact && <span>{name}</span>}
            {count>1 && <small>×{count}</small>}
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
