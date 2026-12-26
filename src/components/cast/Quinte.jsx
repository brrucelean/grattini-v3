import { memo } from "react";
import { CastPortrait } from "./CastPortrait.jsx";
import "./quinte.css";

// Oggetti della scena. Le luci sono dietro ai personaggi, il bordo del
// banco e il vetro davanti. La sequenza dei cassetti non cambia tra i frame.
function Cabinet({ keys }) {
  return <div className="q-cabinet" aria-hidden>
    {Array.from({ length: 40 }, (_, i) =>
      <i key={i} style={{ "--shade": (i * 13 + 19) % 8 }}>
        {keys && (i * 7) % 9 < 6 && <b/>}
      </i>
    )}
  </div>;
}

export function Key({number}) {
  return <svg className="q-key" viewBox="0 0 42 100" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M17 0h8v3h4v11h-4v3h-8v-3h-4V3h4Z" fill="#ecce89"/>
    <path d="M17 4h8v9h-8Z" fill="#38272a"/>
    <path fill="#c47b36" d="M19 11h4v66h10v6h-5v4h5v5h-8v6h-6Z"/>
    <path fill="#ffe59e" d="M18 15h3v82h-3ZM24 77h8v2h-8Zm1 10h8v2h-8Z"/>
    <path fill="#8f4528" d="M17 14h8v6h6v5h6v6h4v20h-5v6h-6v5h-6v5h-7v-5h-6v-5H5v-6H1V31h4v-6h6v-5h6Z"/>
    <path fill="#ecd48b" d="M17 15h8v5h6v5h6v6h4v15h-5v6h-6v5h-6v5h-7v-5h-6v-5H5v-6H1V31h4v-6h6v-5h6Z"/>
    <path fill="#8d3520" d="M17 20h8v4h5v5h5v18h-5v5h-5v5h-8v-5h-5v-5H7V29h5v-5h5Z"/>
    <text x="21" y="46" textAnchor="middle" fill="#ffe7a4" fontSize="18" fontFamily="Tiny5">{number}</text>
  </svg>;
}

export function Lamp(){
  return <svg viewBox="0 0 90 44" className="q-lamp" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#110e12" d="M41 0h8v8h12v5h7v4h7v5h7v6h6v10H2V28h6v-6h7v-5h7v-4h7V8h12Z"/>
    <path fill="#29604f" d="M30 11h30v5h7v5h7v5h7v6H8v-6h7v-5h7v-5h8Z"/>
    <path fill="#67977d" d="M29 15h17v3H29v5h-7v5h-5v-6h5v-4h7Z"/>
    <path fill="#f3c35c" d="M5 33h80v4H5Z"/><path fill="#fff1aa" d="M12 37h66v3H12Zm23 3h20v3H35Z"/>
  </svg>;
}

// Il vetro e i cassetti restano fermi se cambia la battuta.
export const Counter = memo(function Counter({id, children, className="", onSkip, label}) {
  return <section className={`q-counter q-${id} ${className}`} aria-label={label} onClick={onSkip}>
    <div className="q-wing" aria-hidden>
      <Cabinet keys={id==="locanda"}/>
      {id==="vecchio" && <Lamp/>}
      {id==="tabaccaio" && <i className="q-tobacco">T</i>}
      <CastPortrait id={id} size={230} className="q-figure"/>
    </div>
    <div className="q-dialog">{children}</div>
  </section>;
});
