import { memo, useId } from "react";
import { FONT } from "../data/theme.js";
import { inset, SERIES } from "../data/ticketLayout.js";
import { fmtMoney } from "../utils/money.js";
import { TicketMark } from "./TicketMark.jsx";
import { TicketFinish } from "./TicketFinish.jsx";
import { stock } from "./stock.js";
import "./ticket.css";

const INK="#0b0925", PAPER="#f4efff";
const bars="101011100101101000101100110110101011101011001010100101101";
const barcode=[...bars].map((bit,i)=>bit==="1"?'M'+i+' 0v12':'').join('');
const euro=n=>'€'+fmtMoney(n).replace(".", ",");
export const ticketLight={"data-tilt":""};

// Una tasca scucita. L'ultimo spicciolo sta già scivolando fuori.
function EmptyPocket(){
  return <svg viewBox="0 0 74 70" width="100%" height="100%" fill="var(--print)">
    <g transform="rotate(-16 32 29)">
      <path d="M7 6H57V39L32 54 7 39Z"/>
      <path d="M10 15H54V37L32 50 10 37Z" stroke="#f4eaff" strokeWidth="1.5" strokeDasharray="3 2" fill="none"/>
      <path d="M10 11H54M18 22L24 25 31 21 35 26 45 21" stroke="#ede2ff" strokeWidth="3" fill="none"/>
      <path d="M18 24Q22 36 17 42Q27 48 41 42L45 22 35 27 31 22 24 26Z" fill="#efe9ff"/>
      <path d="M29 32L35 33M30 37L34 31" stroke="var(--print)" strokeWidth="1.5"/>
    </g>
    <g transform="translate(53 53) rotate(15)">
      <circle r="14" fill="#f3edff"/><circle r="12" fill="var(--spot)"/>
      <circle r="9" stroke="#fff1fc" fill="none"/><path d="M-5-3L0-6H3V4H5V6H-5V4H-1V-2L-5 0Z" fill="#fff1fc"/>
    </g>
    <path d="M61 27l-2 9M65 39l7-5M60 18l1 5" stroke="var(--spot)" strokeWidth="2"/>
  </svg>;
}

function Lettering({title,foil,matte}){
  const lines=title.split("|");
  return <g transform="translate(162 35) rotate(-3) skewX(-7)">{lines.map((line,i)=>{
    const solo=lines.length===1, short=!solo&&line.length<=3;
    const y=solo?15:i===0?-5:24;
    const width=Math.min(164,line.length*(solo?31:short?18:24));
    const props={textAnchor:"middle",textLength:width,lengthAdjust:"spacingAndGlyphs",
      fontSize:solo?49:short?29:37,strokeLinejoin:"round",paintOrder:"stroke"};
    const key=matte?"#eeeafe":INK;
    return <g key={i}>
      <text {...props} x="1.8" y={y+3} fill={matte?"var(--spot)":INK} stroke={matte?"var(--spot)":INK} strokeWidth="4">{line}</text>
      <text {...props} y={y+1.6} fill={matte?key:"var(--spot)"} stroke={key} strokeWidth="3.5">{line}</text>
      <text {...props} y={y} fill={matte?"var(--print)":foil} stroke={key} strokeWidth={matte?1.8:1.55}>{line}</text>
    </g>;
  })}</g>
}

export const TicketHeader=memo(function TicketHeader({card,layout}){
  const [number,,,title]=SERIES[card.id]||["00",null,null,card.name.toUpperCase()];
  const {grade,cut,ink,light}=stock(card);
  const price=euro(card.cost), matte=grade==="carta", premium=grade==="prisma";
  const id=useId(), foil="url(#"+id+")";
  const stops=premium?["#f0fcff","#9ad4ff","#fff","#ffdbfc",light,"#afa2ff","#eeeaff"]:["#fff",PAPER,light];
  return <div className="print97" data-foil={grade} data-cut={cut}
      aria-label={card.name+", "+price+", premio massimo "+euro(card.maxPrize)}
      style={{"--print":ink,"--spot":light,fontFamily:FONT}}>
    <TicketFinish card={card}/>
    <div className="print97-head" style={{inset:inset(layout.header)}} aria-hidden>
      <div className="print97-mark">
        {matte?<EmptyPocket/>:<TicketMark id={card.id} ink={INK} paper={PAPER} color={ink} accent={light}/>}
      </div>
      <svg viewBox="0 0 300 70" width="100%" height="100%" preserveAspectRatio="none" style={{position:"relative"}}>
        <defs><linearGradient id={id} x1="0" x2="0.12" y1="0" y2="1">
          {stops.map((c,i)=><stop key={i} stopColor={c} offset={i/(stops.length-1)}/>)}
        </linearGradient></defs>
        <Lettering title={title} matte={matte} foil={foil}/>
        <g transform="translate(274 34) rotate(8)" textAnchor="middle" fill={INK}>
          <circle r="24" cy="1.4" fill={matte?light:INK}/>
          <circle r="23" fill={matte?PAPER:foil} stroke={matte?light:INK} strokeWidth="1.6"/>
          <circle r="20.5" stroke={matte?light:INK} fill="none" strokeDasharray="1 1.6"/>
          <text y="-5" fontSize="8" letterSpacing=".7">PREZZO</text>
          <text y="10" fontSize="17" textLength={Math.min(35,price.length*10)} lengthAdjust="spacingAndGlyphs">{price}</text>
        </g>
      </svg>
    </div>
    <div className="print97-bed" style={{inset:inset(layout.play)}}/>
    <svg className="print97-stub" viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden>
      <path d="M0 1H320" stroke={INK} strokeWidth=".8" strokeDasharray="3 2"/>
      <g fill={INK} fontSize="11">
        <text x="12" y="16" letterSpacing="1">GRATTINI</text>
        <text x="76" y="16" fontSize="10">N° {number}</text>
        <path transform="translate(129 6)" d={barcode} stroke={INK}/>
        <text x="307" y="16" textAnchor="end" fontSize="12">FINO A {euro(card.maxPrize)}</text>
      </g>
    </svg>
  </div>
});
