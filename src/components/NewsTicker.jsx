import { useState, useEffect, useMemo, memo } from "react";
import { TICKER_COLORS, TICKER_LABELS, getNewsPool } from "../data/art.js";
import { ANIM } from "../styles/animations.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

// flat: versione della shell desktop — niente glow, niente sfumature, badge fermo.
function NewsTickerImpl({ currentBiome = 0, flat = false }) {
  // Pool notizie = globali + quelle del bioma corrente (ricomputate al cambio bioma)
  const pool = useMemo(() => getNewsPool(currentBiome), [currentBiome]);
  const reducedMotion = useReducedMotion();
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * pool.length));
  const [key, setKey] = useState(0);
  const duration = 10; // secondi traversata

  // Se il pool cambia (nuovo bioma), riparti dall'inizio con una notizia casuale di quel pool
  useEffect(() => {
    setIdx(Math.floor(Math.random() * pool.length));
    setKey(k => k + 1);
  }, [pool]);

  const safeIdx = idx % pool.length;
  const col = flat ? "#d0efff" : TICKER_COLORS[safeIdx % TICKER_COLORS.length];
  const label = flat ? "TG LOCALE" : TICKER_LABELS[safeIdx % TICKER_LABELS.length];

  useEffect(() => {
    // Avvia il prossimo leggermente prima che il testo esca — zero gap
    const t = setTimeout(() => {
      setIdx(i => (i + 1) % pool.length);
      setKey(k => k + 1);
    }, (duration - 0.5) * 1000);
    return () => clearTimeout(t);
  }, [key, pool.length]);

  // Movimento ridotto: niente scorrimento. La notizia resta ferma e leggibile e
  // cambia di colpo allo scadere del timer (stesso ritmo, zero movimento).
  const textStyle = reducedMotion ? {
    position:"static", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis",
    color: col, fontSize:"16px", lineHeight:"26px",
    textShadow: flat ? "none" : `0 0 8px ${col}88, 0 0 16px ${col}44`,
    letterSpacing:"0.3px",
  } : {
    position:"absolute", left:"100%", top:0, whiteSpace:"nowrap",
    color: col, fontSize:"16px", lineHeight:"26px",
    textShadow: flat ? "none" : `0 0 8px ${col}88, 0 0 16px ${col}44`,
    animation: `newsTicker ${duration}s linear forwards`,
    willChange:"transform",
    letterSpacing:"0.3px",
  };

  return (
    <div style={{flex:1, minWidth:0, display:"flex", alignItems:"center", gap:"8px"}}>
      {/* Area testo scorrevole — fade a sinistra, nasce da destra vicino al badge */}
      <div style={{
        flex:1, overflow:"hidden", position:"relative", height:"26px",
        // Con la notizia ferma la maschera taglierebbe le prime parole
        WebkitMaskImage: reducedMotion || flat ? "none" : "linear-gradient(to right, transparent 0%, black 18%)",
        maskImage: reducedMotion || flat ? "none" : "linear-gradient(to right, transparent 0%, black 18%)",
      }}>
        <div key={key} style={textStyle}>
          {flat ? pool[safeIdx].replace(/^🗞️? +/u, "") : pool[safeIdx]}
        </div>
      </div>
      {/* Badge fisso a DESTRA — origine delle notizie */}
      <div style={{
        flexShrink:0,
        background: flat ? "#aa234b" : col, color:flat ? "#f3fcff" : "#000",
        fontSize:"15px", lineHeight:1, letterSpacing:"1px",
        padding:flat ? "3px 12px" : "2px 6px", whiteSpace:"nowrap",
        animation: reducedMotion || flat ? "none" : ANIM.pulseActive,
      }}>{label}</div>
    </div>
  );
}

export const NewsTicker = memo(NewsTickerImpl);
