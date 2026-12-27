import { stamps } from "../Stamps.jsx";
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
  if(phase==="absent" || phase==="waiting") return <section className="cat-receipt" aria-label="Combinazione" role="status">
    <header><span>COMBINAZIONE</span><span>4 UGUALI</span></header>
    <Combination cells={cells} won={won} symbol={symbol}/>
  </section>;
  const text = won ? "Quattro simboli! Ritira il premio." : phase==="hunt" ? [
    "È spuntato! Gratta gli occhi verdi 2 volte in 3 mosse.",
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
  return <div key={cat.turns} aria-hidden="true" className={cat.turns?"cat-leap":"cat-leap cat-entry"} style={{
    "--x0":x(cat.previous)+"%","--y0":y(cat.previous)+"%","--x1":x(cat.target)+"%","--y1":y(cat.target)+"%",
    "--facing":x(cat.target)<x(cat.previous)?-1:1}}>
    <svg viewBox="0 0 90 40" fill="#17132d" shapeRendering="crispEdges">
      <path d="M2 5h4v5h4v4h7v3h10v-4h7v-3h20v3h6V3h3v3h4v3h7V6h4V3h2v16h-4v4h-9v3h18v5H62v-3h-8v-4H38v4h-9v4H14v-5h12v-5H15v-3H8v-4H4v-4H2z"/>
      <path fill="#ccff60" d="M71 13h5v3h-5z"/>
    </svg>
  </div>;
}

export function CatPrint({cell}) {
  if (cell.isJolly) return <span className="cat-joker"><TicketMark id="portaFortuna" accent="#ccff60" color="#e593bb"/><b>JOLLY</b></span>;
  return stamps[cell.symbol] ? <svg className="cat-print" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-label={cell.symbol}>{stamps[cell.symbol]}</svg> : cell.symbol;
}
