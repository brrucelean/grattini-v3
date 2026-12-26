import { useEffect, useRef } from "react";
import { KBtn } from "../kit/Kit.jsx";
import { TicketMark } from "../TicketMark.jsx";
import { catLeader } from "../../utils/nightGames.js";
import { catGifts } from "../../utils/blackCat.js";
import "./blackCat.css";

function Paw(){
  return <svg viewBox="0 0 20 18" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M1 5h3v1h1v4H2V9H1zM5 1h3v1h1v5H6V6H5zM12 1h3v5h-1v1h-3V2h1zM16 5h3v4h-1v1h-3V6h1zM8 8h4v1h2v2h2v2h1v3h-2v1h-3v-1H8v1H5v-1H3v-3h1v-2h2V9h2z"/>
  </svg>;
}

// Il conteggio considera solo l’inchiostro già scoperto.
function Combination({cells,symbol,won}) {
  const exposed = cells.filter(c=>c.scratched && !c.isItem);
  const joker = exposed.some(c=>c.isJolly);
  const ids = exposed.filter(c=>!c.isJolly).map(c=>c.symbol);
  const count = id => ids.filter(s=>s===id).length;
  const leader = symbol || catLeader(exposed)[0];
  const level = Math.min(4,count(leader)+Number(joker));
  return <div className={"cat-combo"+(won?" won":"")} aria-label={level+" simboli su 4"}>
    {Array.from({length:4},(_,i)=><span className={i<level?"ink":""} key={i}>
      {i<level ? i===level-1 && joker && count(leader)<4 ? <TicketMark id="portaFortuna" accent="#ccff60"/> : <CatPrint cell={{symbol:leader}}/> : "?"}
    </span>)}
    <b>{level}/4</b>
  </div>;
}

export function CatReceipt({cat,cells,won,symbol}) {
  const {phase,hits,turns,caught,choice}=cat;
  if(phase==="absent") return <section className="cat-receipt" aria-label="Combinazione" role="status">
    <header><span>COMBINAZIONE</span><span>4 UGUALI</span></header>
    <Combination cells={cells} won={won} symbol={symbol}/>
  </section>;
  const text = won ? "Quattro simboli! Ritira il premio." : phase==="hunt" ? [
    "Gratta gli occhi verdi due volte in tre mosse.",
    caught ? "Preso! Sfiora le ombre e cerca gli occhi verdi." : "Mancato. Sfiora le ombre e cerca gli occhi verdi.",
    "Ultima mossa. Sfiora le ombre e cerca gli occhi verdi."
  ][turns] : phase==="gone" ? "È scappato. Puoi ancora vincere con i simboli."
    : phase==="choose" ? "È dalla tua parte. Scegli cosa fargli scoprire."
    : phase==="helped" ? (choice==="joker" ? "Il gatto ha scoperto il jolly." : cat.opened.length===1 ? "Una casella scoperta dal gatto." : "Due caselle scoperte dal gatto.")+" Nessuna usura."
    : "Hai grattato tutto senza l’aiuto del gatto.";
  return <section className="cat-receipt" aria-label="Caccia al gatto" role="status" aria-atomic="true">
    <header><span>GATTO NERO</span><span>{phase==="hunt" ? "Mossa "+(turns+1)+"/3" : hits+"/2"}</span></header>
    <div className="cat-stamps" aria-label={hits+" prese su 2"}>
      {[0,1].map(n=><span key={n} className={n<hits?"stamped":""}><Paw/></span>)}
      <b>{phase==="gone"?"Fuggito":hits===2?"Preso!":hits===1?"Ancora una":"Due prese"}</b>
    </div>
    <p>{text}</p>
    <Combination cells={cells} won={won} symbol={symbol}/>
  </section>;
}

export function CatChoice({cells,choose}) {
  const {joker,pair}=catGifts(cells);
  const panel = useRef(null);
  useEffect(()=>{ panel.current.querySelector("button:enabled")?.focus({preventScroll:true}); },[]);
  return <div ref={panel} className="st-dock cat-choice" role="group" aria-label="Aiuto del gatto">
    <span><b>Ci pensa lui</b>Zero usura</span>
    <KBtn data-gift="joker" disabled={joker<0} onClick={()=>choose("joker")}>{joker<0?"Jolly scoperto":"Scopri il jolly"}</KBtn>
    <KBtn data-gift="pair" disabled={!pair.length} onClick={()=>choose("pair")}>{pair.length===1?"Apri 1 casella":"Apri 2 a caso"}</KBtn>
  </div>;
}

// Il profilo attraversa la griglia, gli occhi si fermano sotto la lamina.
// Le due sagome si distinguono anche senza colore per le pupille e i baffi.
export function CatEyes({real}) {
  return <span aria-hidden="true" className={"cat-eyes "+(real?"real":"echo")}>
    <svg viewBox="0 0 84 38" shapeRendering="crispEdges">
      <path fill="#201731" opacity=".8" d="M16 2h3v2h4v3h5v3h6V8h16v2h6V7h5V4h4V2h3v24h-4v5h-7v3h-8v2H35v-2h-8v-3h-7v-5h-4Z"/>
      <path fill="#14132a" d="M20 6h2v2h4v3h5v2h22v-2h5V8h4V6h2v20h-5v4H25v-4h-5Z"/>
      <path className="cat-shut" fill="#9283ad" d="M25 21h13v2H25zm21 0h13v2H46z"/>
      <g className="cat-glint">
      {real ? <>
        <g className="cat-blink">
          <path fill="#cbff60" d="M24 15h12v2h3v6H28v-2h-4Zm36 0H48v2h-3v6h11v-2h4Z"/>
          <path fill="#111124" d="M31 15h3v7h-3zm19 0h3v7h-3z"/>
          <path fill="#fffdf3" d="M28 16h3v2h-3zm19 0h3v2h-3z"/>
        </g>
        <path fill="#f3a5b1" d="M39 25h6v2h-2v2h-2v-2h-2z"/>
        <path fill="#221b38" d="M6 22h15v2H6zM9 29h15v2H9zm54-7h15v2H63zm-3 7h15v2H60z"/>
      </> : <path fill="#cc9afa" d="M25 21h3v-3h8v3h2v2h-4v-2h-5v2h-4zm21 0h2v-3h8v3h3v2h-4v-2h-5v2h-4z"/>}
    </g>
    </svg>
  </span>;
}

export function CatLeap({cat}) {
  if (cat.phase!=="hunt" || cat.previous<0) return null;
  const x=i=>i%3*34+16, y=i=>Math.floor(i/3)*34+16;
  return <div key={cat.turns} aria-hidden="true" className="cat-leap" style={{
    "--x0":x(cat.previous)+"%","--y0":y(cat.previous)+"%","--x1":x(cat.target)+"%","--y1":y(cat.target)+"%",
    "--facing":x(cat.target)<x(cat.previous)?-1:1}}>
    <svg viewBox="0 0 90 40" fill="#17132d" shapeRendering="crispEdges">
      <path d="M2 5h4v5h4v4h7v3h10v-4h7v-3h20v3h6V3h3v3h4v3h7V6h4V3h2v16h-4v4h-9v3h18v5H62v-3h-8v-4H38v4h-9v4H14v-5h12v-5H15v-3H8v-4H4v-4H2z"/>
      <path fill="#ccff60" d="M71 13h5v3h-5z"/>
    </svg>
  </div>;
}

const stamps = {
  "🍀": <g fill="#12513b">
    <path d="M12 12 6 6V3h2V1h3v1h2V1h3v2h2v3Zm0 0 6-6h3v2h2v3h-1v2h1v3h-2v2h-3Zm0 0 6 6v2h-2v2h-3v-1h-2v1H8v-2H6v-2Zm0 0-6 6H3v-2H1v-3h1v-2H1V8h2V6h3Z"/>
    <path fill="#42a94e" d="M12 10 8 6V3h2v1h4V3h2v3Zm2 2 4-4h3v2h-1v4h1v2h-3Zm-2 2 4 4v2h-2v-1h-4v1H8v-2Zm-2-2-4 4H3v-2h1v-4H3V8h3Z"/>
    <path d="M15 15h2v3h2v2h3v3h-4v-2h-2Z"/>
  </g>,
  "🌙": <><path fill="#312459" d="M15 1A11 11 0 1 0 23 15Q4 22 15 1"/><path fill="#8651b2" d="M11 4A8 8 0 1 0 20 18Q5 18 11 4"/><path fill="#b76314" d="m18 3 1 3 4 1-4 1-1 4-1-4-3-1 3-1Z"/></>,
  "⭐": <><path fill="#933416" d="m12 0 4 7 8 2-6 6 1 8-7-4-7 4 1-8-6-6 8-2Z"/><path fill="#ffb629" d="m12 4 3 5 6 1-5 4 1 6-5-4-5 4 1-6-5-4 6-1Z"/><path fill="#ffea89" d="m12 5 2 5-2 2-7-2 5-1Z"/></>,
  "🌈": <><path fill="#be342d" d="M0 17a12 12 0 0 1 24 0Z"/><path fill="#f39236" d="M3 17a9 9 0 0 1 18 0Z"/><path fill="#175856" d="M6 17a6 6 0 0 1 12 0Z"/><path fill="#fff3cd" d="M9 17a3 3 0 0 1 6 0Z"/><path fill="#32254a" d="M0 17h9v2H0zm15 0h9v2h-9Z"/></>,
  "🐞": <><path fill="#261c36" d="M6 0h2v2h2v1h4V2h2V0h2v3h-2v3h3v4h4v2h-3v4h3v2h-4v3h-4v2H9v-2H5v-3H1v-2h3v-4H1v-2h4V6h3V3H6Z"/><path fill="#dc3320" d="M6 9h5v12H8v-2H6zm7 0h5v10h-2v2h-3Z"/><path fill="#251535" d="M7 11h3v3H7zm7 0h3v3h-3zM8 16h2v2H8zm6 0h2v2h-2z"/></>,
  "💫": <><path fill="#264877" d="M0 21 9 7 18 3l2 11-15 9 3-6Z"/><path fill="#7fc5e1" d="M4 17 12 6l5 6-9 8 4-8Z"/><path fill="#49276b" d="m16 0 2 5 6 1-4 4v6l-5-3-5 1 2-5-4-5 6 1Z"/><path fill="#ed87ad" d="m16 3 1 4h4l-3 2v4l-3-2-3 1 2-4-2-2h3Z"/></>
};

export function CatPrint({cell}) {
  if (cell.isJolly) return <span className="cat-joker"><TicketMark id="portaFortuna" accent="#ccff60" color="#e593bb"/><b>JOLLY</b></span>;
  return stamps[cell.symbol] ? <svg className="cat-print" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-label={cell.symbol}>{stamps[cell.symbol]}</svg> : cell.symbol;
}
