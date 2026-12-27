import { memo, useId } from "react";
import { CARD_TYPES } from "../data/cards.js";
import { FONT } from "../data/theme.js";
import { inset, SERIES } from "../data/ticketLayout.js";
import { fmtMoney } from "../utils/money.js";
import { TicketMark } from "./TicketMark.jsx";
import "./ticket.css";

const INK = "#100e32", PAPER = "#f4efff";
const bars = "101011100101101000101100110110101011101011001010100101101";
const barcode = [...bars].map((bit,i) => bit === "1" ? 'M'+i+' 0v12' : '').join('');
const euro = n => '€' + fmtMoney(n).replace(".", ",");

// Il puntatore muove luce e inclinazione (utils/tilt.js). Sul biglietto che si
// gratta la cornice resta ferma: si muovono solo il timbro e il riflesso, così
// i canvas e la mira non cambiano.
export const ticketLight = { "data-tilt": "" };

function Lettering({ title, accent, foil }) {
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
      <text {...props} x="158" y={y} fill={foil || (i === 0 && !solo ? PAPER : accent)}
        stroke={INK} strokeWidth="2.6">{line}</text>
    </g>;
  });
}

export const TicketHeader = memo(function TicketHeader({ card, layout }) {
  const [number, color, accent, title] = SERIES[card.id] || ["00","#006e75","#ffcf38",card.name.toUpperCase()];
  const price = euro(card.cost);
  const foilId = useId();
  const holographic = (CARD_TYPES.find(c=>c.id===card.id)?.cost ?? card.cost) >= 20;
  return (
    <div className="print97" data-foil={holographic?"prisma":"satin"} aria-label={card.name + ", " + price + ", premio massimo " + euro(card.maxPrize)}
      style={{ "--print":color, "--spot":accent, fontFamily:FONT }}>
      <div className="print97-raster" />
      <div className="print97-head" style={{inset:inset(layout.header)}} aria-hidden>
        <div className="print97-rays" />
        <div className="print97-mark">
          <TicketMark id={card.id} ink={INK} paper={PAPER} color={color} accent={accent}/>
        </div>
        <svg viewBox="0 0 300 70" width="100%" height="100%" preserveAspectRatio="none" style={{position:"relative"}}>
          <defs><linearGradient id={foilId} x1="0" x2="0.35" y1="0" y2="1">
            {["#ffffff","#b9edff",accent,"#ffeffc","#bea6ff"].map((c,i)=><stop key={i} stopColor={c} offset={i/4}/>)}
          </linearGradient></defs>
          <Lettering title={title} accent={accent} foil={holographic?"url(#"+foilId+")":null}/>
          <g transform="translate(272 35) rotate(7)" textAnchor="middle" fill={INK}>
            <circle r="25" cx="1" cy="2" />
            <circle r="24" fill={"url(#"+foilId+")"} stroke={INK} strokeWidth="2" />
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
          <text x="76" y="16" fontSize="10">N° {number}</text>
          <path transform="translate(129 6)" d={barcode} stroke={INK}/>
          <text x="307" y="16" textAnchor="end" fontSize="12">FINO A {euro(card.maxPrize)}</text>
        </g>
      </svg>
    </div>
  );
});
