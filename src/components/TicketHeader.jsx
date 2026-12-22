import { memo } from "react";
import { FONT } from "../data/theme.js";
import { inset, SERIES } from "../data/ticketLayout.js";
import { fmtMoney } from "../utils/money.js";
import { TicketMark } from "./TicketMark.jsx";
import "./ticket.css";

const INK = "#161d38", PAPER = "#fff1ca";
const bars = "101011100101101000101100110110101011101011001010100101101";
const barcode = [...bars].map((bit,i) => bit === "1" ? 'M'+i+' 0v12' : '').join('');
const euro = n => '€' + fmtMoney(n).replace(".", ",");

// La cornice rimane rettangolare durante la grattata. Muoviamo il timbro
// e la luce, senza ricalcolare i canvas né alterare le coordinate dell'input.
function light(e) {
  const el = e.currentTarget;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = el.getBoundingClientRect();
  const axis = n => Math.min(1, Math.max(-1, n * 2 - 1)).toFixed(3);
  el.style.setProperty("--tx", axis((e.clientX - r.left) / r.width));
  el.style.setProperty("--ty", axis((e.clientY - r.top) / r.height));
  el.dataset.lit = "1";
}
function settle(e) {
  const el = e.currentTarget;
  el.style.removeProperty("--tx");
  el.style.removeProperty("--ty");
  delete el.dataset.lit;
}
export const ticketLight = {
  onPointerMove: light, onPointerDown: light, onPointerLeave: settle,
  onPointerCancel: settle, onPointerUp: e => { if(e.pointerType !== "mouse") settle(e); },
};

function Lettering({ title, accent }) {
  const lines = title.split("|");
  return lines.map((line,i) => {
    const solo = lines.length === 1;
    const short = !solo && line.length <= 3;
    const y = solo ? 51 : i === 0 ? 28 : 58;
    const width = Math.min(161, line.length * (solo ? 30 : short ? 17 : 23));
    const props = { textAnchor: "middle", textLength: width, lengthAdjust:"spacingAndGlyphs",
      fontSize: solo ? 48 : short ? 27 : 36, strokeLinejoin:"round", paintOrder:"stroke" };
    return <g key={i}>
      <text {...props} x="160" y={y+2} fill={INK} stroke={INK} strokeWidth="4">{line}</text>
      <text {...props} x="158" y={y} fill={i === 0 && !solo ? PAPER : accent}
        stroke={INK} strokeWidth="2.6">{line}</text>
    </g>;
  });
}

export const TicketHeader = memo(function TicketHeader({ card, layout }) {
  const [number, color, accent, title] = SERIES[card.id] || ["00","#006e75","#ffcf38",card.name.toUpperCase()];
  const price = euro(card.cost);
  return (
    <div className="print97" aria-label={card.name + ", " + price + ", premio massimo " + euro(card.maxPrize)}
      style={{ "--print":color, "--spot":accent, fontFamily:FONT }}>
      <div className="print97-raster" />
      <div className="print97-head" style={{inset:inset(layout.header)}} aria-hidden>
        <div className="print97-rays" />
        <div className="print97-mark">
          <TicketMark id={card.id} ink={INK} paper={PAPER} color={color} accent={accent}/>
        </div>
        <svg viewBox="0 0 300 70" width="100%" height="100%" preserveAspectRatio="none" style={{position:"relative"}}>
          <Lettering title={title} accent={accent}/>
          <g transform="translate(272 35) rotate(7)" textAnchor="middle" fill={INK}>
            <circle r="25" cx="1" cy="2" />
            <circle r="24" fill={PAPER} stroke={INK} strokeWidth="2" />
            <circle r="20.5" stroke={INK} fill="none" strokeDasharray="2 2" />
            <text y="-6" fontSize="8" letterSpacing="1">PREZZO</text>
            <text y="10" fontSize="17" textLength={Math.min(34,price.length*10)} lengthAdjust="spacingAndGlyphs">{price}</text>
          </g>
        </svg>
      </div>
      <div className="print97-bed" style={{inset:inset(layout.play)}}/>
      <svg className="print97-stub" viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden>
        <rect width="320" height="24" fill={PAPER}/>
        <path d="M5 1H315" stroke={INK} strokeDasharray="3 2" />
        <g fill={INK} fontSize="11">
          <text x="12" y="16" letterSpacing="1">GRATTINI</text>
          <text x="76" y="16" fontSize="10">97 / {number}</text>
          <path transform="translate(129 6)" d={barcode} stroke={INK}/>
          <text x="307" y="16" textAnchor="end" fontSize="12">FINO A {euro(card.maxPrize)}</text>
        </g>
      </svg>
    </div>
  );
});
