import {Asset} from "../Asset.jsx";
import { PrintMark } from "../PrintMark.jsx";
import "../kit/kit.css";
import "./shell.css";

// ─── AVVISI CHE SPARISCONO DA SOLI ───────────────────────────────
// Notizie da leggere al volo (un grattatore finito, un effetto esaurito).
// Stato in scratchlite (showToast); la riga nello scontrino resta comunque.
export function GameToasts({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div aria-live="polite" className="sh-toasts">
      {toasts.map(t => (
        <div key={t.id} role="status" style={{ animation: `shOut ${t.ms}ms steps(8) forwards` }}>
          <div className="sh-toast k-drop">
            <span style={{ fontSize: 32, lineHeight: 1 }}>{t.assetId?<Asset id={t.assetId} size={44} pixel={false}/>:<PrintMark symbol={t.emoji}/>}</span>
            <span>{t.title && <b>{t.title}</b>}{t.text}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
