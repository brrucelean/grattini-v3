import { TOKENS, TOKEN_RARITY, TOKEN_RARITY_COLOR } from "../../data/tokens.js";
import { Pedina } from "../map/Pedina.jsx";
import {rosette} from "../event/securityPrint.js";
import "../kit/foil.css";
import "../kit/kit.css";
import "../shell/shell.css";

// ─── SCHEDA PEDINA — vantaggio, difetto, quando ──────────────────
// La stessa scheda ovunque: sulla mappa, nello zaino, nelle scelte.
const ROWS = [["pro", "VANTAGGIO", "#a6cfff"], ["contro", "DIFETTO", "#ff9da8"], ["quando", "QUANDO", "#d3c6ff"]];

export function TokenCard({ id, compact = false, badge = null, tilt = true, i = 0 }) {
  const t = TOKENS[id];
  if (!t) return null;
  return (
    <article className={`tk-card security k-tilt${compact ? " is-small" : ""}`} data-tilt={tilt ? "" : undefined} style={{ "--i": i, "--deg": 4, "--rosette":rosette }}>
      <span className="pic seal"><Pedina id={id} size={compact ? 38 : 58} /></span>
      <div style={{ minWidth: 0 }}>
        <h3 style={badge?{paddingRight:70}:undefined}>{t.name}</h3>
        <span className="k-chip" style={{ "--tone": TOKEN_RARITY_COLOR[t.rarity], marginTop: 6 }}>{TOKEN_RARITY[t.rarity].label}</span>
        <dl>
          {ROWS.map(([key, label, color]) => t[key] && (
            <div key={key}><dt style={{ color }}>{label}</dt><dd>{t[key]}</dd></div>
          ))}
        </dl>
      </div>
      {badge && <span className="k-stamp" style={{ position: "absolute", top: 6, right: 10, zIndex: 5 }}>{badge}</span>}
    </article>
  );
}
