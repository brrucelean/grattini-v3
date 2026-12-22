import { TOKENS, TOKEN_RARITY, TOKEN_RARITY_COLOR } from "../../data/tokens.js";
import { Pedina } from "../map/Pedina.jsx";
import "../kit/kit.css";
import "../shell/shell.css";

// ─── SCHEDA PEDINA — vantaggio, difetto, quando ──────────────────
// La stessa scheda ovunque: sulla mappa, nello zaino, nelle scelte.
const ROWS = [["pro", "VANTAGGIO", "#12634e"], ["contro", "DIFETTO", "#b32917"], ["quando", "QUANDO", "#5a5340"]];

export function TokenCard({ id, compact = false, badge = null, tilt = true, i = 0 }) {
  const t = TOKENS[id];
  if (!t) return null;
  return (
    <article className={`tk-card k-sheet k-tilt k-foil${compact ? " is-small" : ""}`} data-tilt={tilt ? "" : undefined} style={{ "--i": i, "--deg": 6 }}>
      <span className="pic"><Pedina id={id} size={compact ? 38 : 58} /></span>
      <div style={{ minWidth: 0 }}>
        <h3>{t.name}</h3>
        <span className="k-chip" style={{ "--tone": TOKEN_RARITY_COLOR[t.rarity], marginTop: 6 }}>{TOKEN_RARITY[t.rarity].label}</span>
        <dl>
          {ROWS.map(([key, label, color]) => t[key] && (
            <div key={key}><dt style={{ color }}>{label}</dt><dd>{t[key]}</dd></div>
          ))}
        </dl>
      </div>
      {badge && <span className="k-stamp" style={{ position: "absolute", top: -10, right: 10, zIndex: 5 }}>{badge}</span>}
    </article>
  );
}
