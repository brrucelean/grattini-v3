import { CastPortrait } from "../cast/CastPortrait.jsx";
import { FONT } from "../../data/theme.js";
import { Asset } from "../Asset.jsx";
import "../kit/kit.css";

// ─── RITRATTO DI SCENA — soglia, dialoghi, tutorial, locanda ────
// Una figurina: raggi stampati nel colore della scena, cornice di carta, il
// personaggio su un piano più vicino che scorre contro il fondo quando il
// puntatore si muove. Respira piano; con "riduci movimento" resta fermo.
export function StagePortrait({ spriteId, art = null, icon = "?", accent, size = 200 }) {
  if(spriteId?.startsWith("spr-") && !["spr-zaino","spr-start"].includes(spriteId)) {
    return <CastPortrait id={spriteId} size={size} style={{alignSelf:"end"}}/>;
  }
  return (
    <div className="k-portrait k-tilt k-foil" data-tilt="" style={{ width: size, height: size, "--accent": accent }}>
      <div className="k-portrait-rays" />
      <div className="k-portrait-fig">
        {spriteId ? (
          <Asset id={spriteId} size="100%" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : art ? (
          <pre style={{ margin: 0, color: "#ffcf38", fontSize: 14, lineHeight: 1.1, fontFamily: FONT, textAlign: "left" }}>
            {art.map((line, i) => <span key={i}>{line}{"\n"}</span>)}
          </pre>
        ) : (
          <span style={{ fontSize: Math.round(size * 0.46), lineHeight: 1 }}>{icon}</span>
        )}
      </div>
    </div>
  );
}
